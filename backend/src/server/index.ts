import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { Pool } from 'pg';
import { z } from 'zod';
import {
  CURRENCY_CODE,
  parsePatternText,
  SellerApplicationSchema,
  UserProfileUpdateSchema,
  validatePatternPart,
} from '@crochet-studio/shared';
import { logError, logInfo } from '../lib/logger.js';
import {
  hashPassword,
  signJwt,
  verifyJwt,
  verifyPassword,
  type AuthTokenPayload,
} from './security.js';

/**
 * Lightweight Node.js 24 HTTP API server for AWS EC2 + RDS (PostgreSQL) + S3.
 * Zero extra web framework dependencies — uses built-in node:http + node:crypto + pg.
 *
 * Required env vars on EC2:
 *   DATABASE_URL   (RDS PostgreSQL connection string)
 *   JWT_SECRET     (>= 32 random chars)
 *   PORT           (default 4000)
 *   CORS_ORIGIN    (e.g. https://your-domain or http://localhost:5173)
 */

const PORT = Number(process.env['PORT'] ?? 4000);
const DATABASE_URL = process.env['DATABASE_URL'] ?? '';
const JWT_SECRET = process.env['JWT_SECRET'] ?? '';
const CORS_ORIGIN = process.env['CORS_ORIGIN'] ?? 'http://localhost:5173';

const pool = DATABASE_URL ? new Pool({ connectionString: DATABASE_URL, max: 10 }) : null;

const SignupSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

const ValidateTextSchema = z.object({
  notation: z.string().min(1).max(20_000),
  construction: z.enum(['flat', 'round', 'spiral']).default('spiral'),
});

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    'content-type': 'application/json',
    'cache-control': 'no-store',
    'access-control-allow-origin': CORS_ORIGIN,
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'access-control-allow-headers': 'authorization,content-type',
  });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = chunk as Buffer;
    total += buf.length;
    if (total > 1_000_000) throw new Error('Payload too large');
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function getAuth(req: IncomingMessage): AuthTokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyJwt(header.slice(7).trim(), JWT_SECRET);
}

function requireDb(): Pool {
  if (!pool) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return pool;
}

const server = createServer(async (req, res) => {
  const method = (req.method ?? 'GET').toUpperCase();
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const path = url.pathname;

  if (method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  try {
    // Public health check
    if (method === 'GET' && path === '/health') {
      sendJson(res, 200, {
        status: 'ok',
        mode: 'ec2-rds-s3',
        currency: CURRENCY_CODE,
        dbConfigured: Boolean(pool),
      });
      return;
    }

    // Public deterministic pattern validation
    if (method === 'POST' && path === '/patterns/validate') {
      const parsed = ValidateTextSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Invalid input', details: parsed.error.issues });
        return;
      }
      const p = parsePatternText(parsed.data.notation);
      const report = validatePatternPart({
        id: 'input-part',
        name: 'Main Part',
        construction: parsed.data.construction,
        rows: p.rows,
      });
      sendJson(res, 200, {
        valid: report.valid && p.issues.every((i) => i.severity !== 'error'),
        totalStitches: report.totalStitches,
        issues: [...p.issues, ...report.issues],
        rowSummaries: report.rowSummaries,
      });
      return;
    }

    // Signup (strictly creates role = 'customer'; self-granting seller is impossible)
    if (method === 'POST' && path === '/auth/signup') {
      const db = requireDb();
      const parsed = SignupSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Invalid signup data', details: parsed.error.issues });
        return;
      }
      const hash = hashPassword(parsed.data.password);
      const result = await db.query<{ id: string; role: 'customer'; display_name: string }>(
        `INSERT INTO users (email, password_hash, display_name, role)
         VALUES ($1, $2, $3, 'customer')
         RETURNING id, role, display_name`,
        [parsed.data.email.toLowerCase(), hash, parsed.data.displayName],
      );
      const user = result.rows[0]!;
      const token = signJwt(user.id, user.role, JWT_SECRET);
      logInfo('auth.signup', { role: user.role });
      sendJson(res, 201, { token, user: { id: user.id, role: user.role, displayName: user.display_name } });
      return;
    }

    // Login
    if (method === 'POST' && path === '/auth/login') {
      const db = requireDb();
      const parsed = LoginSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Invalid login data' });
        return;
      }
      const result = await db.query<{
        id: string;
        password_hash: string;
        role: AuthTokenPayload['role'];
        display_name: string;
      }>(
        `SELECT id, password_hash, role, display_name FROM users WHERE email = $1`,
        [parsed.data.email.toLowerCase()],
      );
      const user = result.rows[0];
      if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
        sendJson(res, 401, { error: 'Invalid email or password.' });
        return;
      }
      const token = signJwt(user.id, user.role, JWT_SECRET);
      logInfo('auth.login', { role: user.role });
      sendJson(res, 200, { token, user: { id: user.id, role: user.role, displayName: user.display_name } });
      return;
    }

    // Public marketplace product browse
    if (method === 'GET' && path === '/marketplace/products') {
      const db = requireDb();
      const result = await db.query(
        `SELECT id, seller_id, title, description, category, price_paise, currency, stock,
                lead_time_days, gift_wrapping_enabled, gift_wrap_price_paise, image_s3_keys
         FROM products WHERE active = TRUE ORDER BY created_at DESC LIMIT 50`,
      );
      sendJson(res, 200, { items: result.rows });
      return;
    }

    // --- Protected endpoints below (require valid HS256 JWT) ---
    const auth = getAuth(req);
    if (!auth) {
      sendJson(res, 401, { error: 'Unauthorized: valid Bearer token required.' });
      return;
    }

    if (method === 'GET' && path === '/me') {
      const db = requireDb();
      const result = await db.query(
        `SELECT id, display_name, role, skill_level, preferred_yarn_weight, interests, onboarding_completed
         FROM users WHERE id = $1`,
        [auth.sub],
      );
      if (!result.rows[0]) {
        sendJson(res, 404, { error: 'User not found' });
        return;
      }
      sendJson(res, 200, result.rows[0]);
      return;
    }

    if (method === 'PUT' && path === '/me') {
      const db = requireDb();
      const parsed = UserProfileUpdateSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Invalid profile update', details: parsed.error.issues });
        return;
      }
      const u = parsed.data;
      await db.query(
        `UPDATE users SET
           display_name = COALESCE($1, display_name),
           skill_level = COALESCE($2, skill_level),
           preferred_yarn_weight = COALESCE($3, preferred_yarn_weight),
           interests = COALESCE($4::jsonb, interests),
           onboarding_completed = COALESCE($5, onboarding_completed),
           updated_at = NOW()
         WHERE id = $6`,
        [
          u.displayName ?? null,
          u.skillLevel ?? null,
          u.preferredYarnWeight ?? null,
          u.interests ? JSON.stringify(u.interests) : null,
          u.onboardingCompleted ?? null,
          auth.sub,
        ],
      );
      sendJson(res, 200, { updated: true });
      return;
    }

    // Projects (strict ownership: owner_id = auth.sub)
    if (method === 'GET' && path === '/projects') {
      const db = requireDb();
      const result = await db.query(
        `SELECT id, title, status, pattern_id, progress_pct, notes, updated_at
         FROM projects WHERE owner_id = $1 ORDER BY updated_at DESC LIMIT 50`,
        [auth.sub],
      );
      sendJson(res, 200, { items: result.rows });
      return;
    }

    // Seller application (never self-grants seller role)
    if (method === 'POST' && path === '/seller-applications') {
      const db = requireDb();
      const parsed = SellerApplicationSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Invalid application', details: parsed.error.issues });
        return;
      }
      const a = parsed.data;
      const result = await db.query<{ id: string }>(
        `INSERT INTO seller_applications (applicant_id, store_name, store_type, location, description, policies)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [auth.sub, a.storeName, a.storeType, a.location, a.description, a.policies],
      );
      sendJson(res, 201, { id: result.rows[0]!.id, status: 'pending_review' });
      return;
    }

    // Admin-only seller approval
    const approveMatch = /^\/admin\/seller-applications\/([^/]+)\/approve$/.exec(path);
    if (method === 'POST' && approveMatch) {
      if (auth.role !== 'admin') {
        sendJson(res, 403, { error: 'Forbidden: admin role required.' });
        return;
      }
      const db = requireDb();
      const appId = approveMatch[1]!;
      const updated = await db.query<{ applicant_id: string }>(
        `UPDATE seller_applications SET status = 'approved', reviewed_by = $1, updated_at = NOW()
         WHERE id = $2 RETURNING applicant_id`,
        [auth.sub, appId],
      );
      if (!updated.rows[0]) {
        sendJson(res, 404, { error: 'Application not found.' });
        return;
      }
      await db.query(`UPDATE users SET role = 'seller', updated_at = NOW() WHERE id = $1`, [
        updated.rows[0].applicant_id,
      ]);
      sendJson(res, 200, { applicationId: appId, status: 'approved', roleGranted: 'seller' });
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    logError('server.error', { error: err instanceof Error ? err.name : 'UnknownError' });
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  logInfo('server.started', { port: PORT, dbConfigured: Boolean(pool) });
});
