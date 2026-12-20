import {
  addMoney,
  AiDesignRequestSchema,
  assertOrderTransition,
  createMoney,
  GIFT_WRAP_FEE_PAISE,
  multiplyMoney,
  parsePatternText,
  YARN_WEIGHT_SPECS,
  type AiDesignResult,
  type CrochetPattern,
  type CrochetProject,
  type MarketplaceListing,
  type MarketplaceOrder,
} from '@crochet-studio/shared';
import {
  DEMO_LISTINGS,
  DEMO_ORDERS,
  DEMO_PATTERNS,
  DEMO_PROJECTS,
  DEMO_USER,
} from '@/dev-fixtures/demoData';
import type { UserProfile } from '@/types/auth';
import type { AppServices } from './interfaces';

/**
 * MOCK ADAPTERS — Active ONLY when VITE_DEMO_MODE=true.
 * Initial data comes from apps/web/src/dev-fixtures.
 * Mutations persist only in browser memory/session for local demo testing (NOT AWS).
 */
export function createDemoServices(): AppServices {
  let currentUser: UserProfile | null = {
    id: DEMO_USER.id,
    email: 'demo@crochet-studio.local',
    displayName: DEMO_USER.displayName,
    role: DEMO_USER.role,
    skillLevel: 'beginner',
    interests: ['coasters', 'amigurumi'],
    preferredYarnWeight: 'worsted',
    onboardingCompleted: true,
  };
  let patterns: CrochetPattern[] = DEMO_PATTERNS.map((p) => structuredClone(p));
  let projects: CrochetProject[] = DEMO_PROJECTS.map((p) => structuredClone(p));
  let listings: MarketplaceListing[] = DEMO_LISTINGS.map((l) => structuredClone(l));
  let orders: MarketplaceOrder[] = DEMO_ORDERS.map((o) => structuredClone(o));

  return {
    auth: {
      mode: 'demo',
      async getCurrentUser() {
        return currentUser ? { ...currentUser } : null;
      },
      async signIn(input) {
        currentUser = {
          id: DEMO_USER.id,
          email: input.email.trim().toLowerCase(),
          displayName: input.email.split('@')[0] || 'Demo Maker',
          role: input.role ?? currentUser?.role ?? 'buyer',
          skillLevel: currentUser?.skillLevel ?? 'beginner',
          interests: currentUser?.interests ?? ['coasters'],
          preferredYarnWeight: currentUser?.preferredYarnWeight ?? 'worsted',
          onboardingCompleted: currentUser?.onboardingCompleted ?? true,
        };
        return { ...currentUser };
      },
      async signUp(input) {
        currentUser = {
          id: `demo-user-${Date.now()}`,
          email: input.email.trim().toLowerCase(),
          displayName: input.displayName.trim(),
          role: input.role,
          skillLevel: 'beginner',
          interests: [],
          preferredYarnWeight: 'worsted',
          onboardingCompleted: false,
        };
        return { ...currentUser };
      },
      async signOut() {
        currentUser = null;
      },
      async updateProfile(patch) {
        if (!currentUser) throw new Error('Not signed in');
        currentUser = { ...currentUser, ...patch };
        return { ...currentUser };
      },
      async completeOnboarding(input) {
        if (!currentUser) throw new Error('Not signed in');
        currentUser = {
          ...currentUser,
          skillLevel: input.skillLevel,
          interests: input.interests,
          preferredYarnWeight: input.preferredYarnWeight,
          onboardingCompleted: true,
        };
        return { ...currentUser };
      },
    },
    dashboard: {
      mode: 'demo',
      async getSummary() {
        const activeProjects = projects.filter((p) => p.status !== 'completed');
        const openOrders = orders.filter(
          (o) => o.status !== 'delivered' && o.status !== 'cancelled' && o.status !== 'refunded',
        );
        return {
          isSampleData: true,
          activeProjectsCount: activeProjects.length,
          savedPatternsCount: patterns.length,
          openOrdersCount: openOrders.length,
          learningProgressPct: 36,
          recentPatternTitles: patterns.slice(0, 3).map((p) => p.title),
          recentProjects: projects.slice(0, 3).map((p, idx) => ({
            id: p.id,
            title: p.patternTitle,
            yarnLabel: p.yarnLabel,
            progressPct: Math.round((p.currentRowIndex / Math.max(1, p.totalRows)) * 100),
            accentHex: idx % 2 === 0 ? '#D99BA6' : '#C7D4C0',
          })),
          currentOrders: openOrders.slice(0, 3).map((o) => ({
            id: o.id,
            title: o.listingTitle,
            status: o.status.replaceAll('_', ' '),
            totalPaise: o.total.amountPaise,
          })),
          recommendedProducts: listings
            .filter((l) => l.active)
            .slice(0, 3)
            .map((l) => ({
              id: l.id,
              title: l.title,
              sellerName: l.sellerName,
              pricePaise: l.price.amountPaise,
              accentHex: l.accentHex,
              isSample: true,
            })),
        };
      },
    },
    data: {
      mode: 'demo',
      async listPatterns() {
        return [...patterns];
      },
      async savePattern(pattern) {
        const idx = patterns.findIndex((p) => p.id === pattern.id);
        const next = { ...pattern, updatedAt: new Date().toISOString() };
        if (idx >= 0) {
          patterns = patterns.map((p, i) => (i === idx ? next : p));
        } else {
          patterns = [next, ...patterns];
        }
        return next;
      },
      async deletePattern(patternId) {
        patterns = patterns.filter((p) => p.id !== patternId);
      },
      async listProjects() {
        return [...projects];
      },
      async saveProject(project) {
        const idx = projects.findIndex((p) => p.id === project.id);
        const next = { ...project, updatedAt: new Date().toISOString() };
        if (idx >= 0) {
          projects = projects.map((p, i) => (i === idx ? next : p));
        } else {
          projects = [next, ...projects];
        }
        return next;
      },
      async listListings() {
        return [...listings];
      },
      async toggleListingActive(listingId) {
        const found = listings.find((l) => l.id === listingId);
        if (!found) throw new Error('Listing not found');
        const updated = { ...found, active: !found.active };
        listings = listings.map((l) => (l.id === listingId ? updated : l));
        return updated;
      },
      async listOrders() {
        return [...orders];
      },
      async placeOrder(input) {
        const listing = listings.find((l) => l.id === input.listingId);
        if (!listing || !listing.active) throw new Error('Listing unavailable');
        if (input.quantity <= 0 || input.quantity > listing.stock) {
          throw new Error('Requested quantity exceeds available stock');
        }
        const subtotal = multiplyMoney(listing.price, input.quantity);
        const giftWrapFee = createMoney(input.isGift ? GIFT_WRAP_FEE_PAISE : 0);
        const total = addMoney(subtotal, giftWrapFee);
        const now = new Date().toISOString();
        const order: MarketplaceOrder = {
          id: `demo-order-${Date.now()}`,
          buyerId: DEMO_USER.id,
          sellerId: listing.sellerId,
          sellerName: listing.sellerName,
          listingId: listing.id,
          listingTitle: listing.title,
          quantity: input.quantity,
          unitPrice: listing.price,
          subtotal,
          gift: {
            isGift: input.isGift,
            recipientName: input.recipientName.trim(),
            message: input.giftMessage.trim(),
            giftWrapFee,
          },
          total,
          status: 'paid', // MOCK ONLY — no real payment charged
          messages: [],
          createdAt: now,
          updatedAt: now,
        };
        listings = listings.map((l) =>
          l.id === listing.id ? { ...l, stock: l.stock - input.quantity } : l,
        );
        orders = [order, ...orders];
        return order;
      },
      async transitionOrder(orderId, nextStatus, role) {
        const found = orders.find((o) => o.id === orderId);
        if (!found) throw new Error('Order not found');
        const validated = assertOrderTransition(found.status, nextStatus, role);
        const updated = { ...found, status: validated, updatedAt: new Date().toISOString() };
        orders = orders.map((o) => (o.id === orderId ? updated : o));
        return updated;
      },
      async addOrderMessage(orderId, senderRole, body) {
        const found = orders.find((o) => o.id === orderId);
        if (!found) throw new Error('Order not found');
        const trimmed = body.trim();
        if (!trimmed) throw new Error('Message cannot be empty');
        const now = new Date().toISOString();
        const updated: MarketplaceOrder = {
          ...found,
          updatedAt: now,
          messages: [
            ...found.messages,
            {
              id: `demo-msg-${Date.now()}`,
              orderId,
              senderRole,
              senderName: senderRole === 'seller' ? found.sellerName : DEMO_USER.displayName,
              body: trimmed,
              sentAt: now,
            },
          ],
        };
        orders = orders.map((o) => (o.id === orderId ? updated : o));
        return updated;
      },
    },
    ai: {
      mode: 'demo',
      isAvailable: () => true,
      describeStatus: () =>
        'MOCK DEMO GENERATOR active (VITE_DEMO_MODE=true). Not connected to AWS Bedrock.',
      async generateDesign(rawRequest): Promise<AiDesignResult> {
        const req = AiDesignRequestSchema.parse(rawRequest);
        const now = new Date().toISOString();
        const spec = YARN_WEIGHT_SPECS[req.yarnWeight];

        const notation =
          req.construction === 'flat'
            ? [
                'Row 1: ch 12 (12)',
                'Row 2: sc 12 (12)',
                req.difficulty === 'beginner' ? 'Row 3: sc 12 (12)' : 'Row 3: hdc 12 (12)',
                'Row 4: sc 12 (12)',
              ].join('\n')
            : req.construction === 'round'
              ? [
                  'Round 1: mr, sc 8 (8)',
                  'Round 2: *inc* x8 (16)',
                  'Round 3: sc 16 (16)',
                  'Round 4: sc 16 (16)',
                ].join('\n')
              : [
                  'Round 1: mr, sc 6 (6)',
                  'Round 2: *inc* x6 (12)',
                  'Round 3: *sc 1, inc 1* x6 (18)',
                  req.difficulty === 'beginner'
                    ? 'Round 4: *sc 2, inc 1* x6 (24)'
                    : 'Round 4: sc 18 (18)',
                ].join('\n');

        const parsed = parsePatternText(notation);
        const titleSnippet = req.prompt.slice(0, 42).trim();
        const pattern: CrochetPattern = {
          id: `demo-ai-${Date.now()}`,
          title: `AI Draft: ${titleSnippet}`,
          description: `Generated by local demo mock adapter from prompt: "${req.prompt}"`,
          difficulty: req.difficulty,
          hookSizeMm: spec.recommendedHookMinMm,
          yarnWeight: req.yarnWeight,
          schemaVersion: 1,
          createdAt: now,
          updatedAt: now,
          parts: [
            {
              id: 'ai-part-1',
              name: req.construction === 'flat' ? 'Main Panel' : 'Main Body',
              construction: req.construction,
              colorHex: req.colorHex,
              rows: parsed.rows,
            },
          ],
        };

        return {
          source: 'demo_mock',
          designBrief: `MOCK BRIEF (${req.difficulty}, ${req.construction}, ${spec.label}): A compact piece inspired by "${req.prompt}", paired with a ${spec.recommendedHookMinMm} mm hook.`,
          colorPalette: [req.colorHex, '#FFF9F2', '#DCD4EF', '#C7D4C0'],
          pattern,
          notation,
          notes:
            'Produced by the local deterministic demo mock adapter (NOT AWS Bedrock). Validated against @crochet-studio/shared stitch topology rules.',
        };
      },
    },
    payments: {
      mode: 'demo',
      isAvailable: () => false,
      describeStatus: () => 'Marketplace payment adapter arrives in Phase 6 (INR integer paise).',
    },
  };
}
