# Architecture — Crochet Studio AI

## Overview

Crochet Studio AI uses an npm workspace monorepo with strict TypeScript across all packages:

- **Frontend (`apps/web`):** React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, shadcn/ui primitives (Radix UI), React Router, Zustand, TanStack Query, React Hook Form, Zod, Lucide React.
- **3D Engine (Phase 3):** Three.js, React Three Fiber, Drei. Procedural crochet geometry driven by the shared stitch DSL. Optional GLB props (hook). **No physics engine.** Every 3D view provides an accessible non-3D fallback.
- **Shared Core (`packages/shared`):** Pure TypeScript contracts, Zod schemas, stitch definitions, pattern DSL types, order state machine, and integer-paise INR money utilities imported by both frontend and backend Lambdas.
- **Backend (`backend/`):** AWS Lambda (Node.js 24 LTS, TypeScript bundled with `esbuild`), API Gateway (HTTP API + Cognito JWT authorizer), Cognito, DynamoDB (single-table), S3 (Phase 7), Bedrock (Phase 5), CloudWatch, AWS SAM (`crochet-studio-dev`).
- **Hosting:** Amplify Hosting is for the **frontend only** (no Amplify Gen 2 backend).

## Pure Crochet Topology Core (`packages/shared/src/crochet/`)

Zero Three.js imports. Runs identically in Node.js (tests, Lambdas, pattern tooling) and the browser.

- **Data-Driven Stitch Definitions (`stitchDefs.ts`):** All 8 core stitches (`chain`, `slip_stitch`, `single_crochet`, `half_double_crochet`, `double_crochet`, `increase`, `decrease`, `magic_ring`) declare `loopsConsumed`, `loopsProduced`, `netCountChange`, `height`, `width`, `yarnWraps`, and ordered named local `yarnPath` waypoints (`entry`, `insert`, `wrap`, `exit`, etc.).
- **Topology Graph (`graph.ts`):** Every stitch node stores `id`, `type`, `rowOrRoundIndex`, `indexInRow`, `positionHint` (logical yarn-diameter coordinates, not final 3D), `inputLoopIds`, `outputLoopIds`, neighbour links (`left`, `right`, `below[]`, `above[]`), `colour`, `completionState`, and `yarnPathRef`. Every non-foundation stitch (`chain`, `magic_ring`) must reference loops actually produced by the previous row/round; `validateGraph()` throws `CrochetTopologyError` on any violation.
- **Construction Modes & Operations (`operations.ts`):** Pure functions returning new immutable graphs with structural sharing:
  - Flat rows (`startChain`, `addRow`) with turning chains and alternating `forward` / `reverse` direction.
  - In the round (`startMagicRing`, `addRound`, `buildFromShapeProfile`) for `spiral` and `joined_round`, supporting `cylinder`, `sphere`, and `cone` target profiles (e.g., `[6, 12, 18, 24, 24, 24, 18, 12, 6]`).
  - Targeted shaping (`addIncrease`, `addDecrease`), scoped `changeColour` (`all`, `row`, `node`), and serialisable `CommandHistory` (`applyCommand`, `undo`, `redo`).
- **Serialisation (`serialization.ts`):** `toJSON` / `fromJSON` enforce `version: 1`, Zod schema validation, and full `validateGraph()` invariant checks.

### Known Limitations of the Topology Model

1. **No physical cloth simulation:** `positionHint` values are deterministic logical coordinates in yarn-diameter units; gravity, tension relaxation, stuffing pressure, and yarn-to-yarn collisions are intentionally excluded (no physics engine).
2. **Even shaping distribution:** `addRound(..., { targetCount })` distributes increases/decreases programmatically to hit the exact count; asymmetrical sculptural shaping requires explicit `addIncrease`/`addDecrease` edits.
3. **Single connected fabric per graph:** Multi-part assembly (e.g., sewing separate amigurumi limbs onto a body) is modeled as multiple graphs/parts rather than cross-part loop edges in v1.
4. **Loop-level mutations locked once built upon:** `addIncrease`/`addDecrease` intentionally reject edits to stitches that already have `above[]` links so topology integrity cannot silently break.
5. **Symbolic yarn paths:** `yarnPath` waypoints are normalized local guide curves meant to be interpreted by a downstream renderer without prescribing exact mesh subdivision.

## 3D Crochet Rendering Pipeline (`apps/web/src/features/crochet-simulator/`)

Reads the immutable `CrochetGraph` strictly through Zustand selectors; the 3D scene never mutates topology directly.

- **Separate modules:** `layout.ts` (pure 3D placement), `yarnPath.ts` (seeded Catmull-Rom control points), `yarnGeometry.ts` (`TubeGeometry` + per-vertex color + UVs + row merge + disposal), `materials.ts` (canvas-generated diagonal yarn ply bump map — zero external images), `instancing.ts` (`RowMeshCache` incremental per-row rebuild + `groupForInstancing`), `HookProp.tsx` (optional GLB with `LatheGeometry` fallback), `simulatorStore.ts` (Zustand read-only selectors), `CrochetSimulatorScene.tsx` (R3F studio scene with OrbitControls + dev-only `<Stats />`).
- **Performance strategy:** Stitches are grouped by row/round and merged into one non-indexed `BufferGeometry` per row with per-vertex colours. `RowMeshCache` rebuilds ONLY rows whose signature changed and disposes removed geometries. Above `2,000` stitches, `resolveLodConfig()` degrades tubular/radial segments gracefully (`14/7` → `8/5`).

### Optional Crochet Hook GLB (`public/models/hook.glb`) — Blender Authoring Guide

1. Model the hook in Blender with `+Y` as shaft length, centered at the handle/shaft transition (`~1.7m` scaled to match `LatheGeometry` fallback or adjust scale on import).
2. Keep triangle count under `3,000` tris. Use two PBR materials: pastel matte handle (`roughness ~0.42`) and brushed metal shaft (`metalness ~0.82`, `roughness ~0.22`).
3. Apply all transforms (`Ctrl+A` → Scale & Rotation) and export as **glTF Binary (`.glb`)** to `apps/web/public/models/hook.glb`.
4. When absent, `HookProp.tsx` logs a console warning and renders the procedural `LatheGeometry` hook automatically.

### Rendering Limitations & Unmeasured FPS Note

- **Measured FPS:** **NOT MEASURED in browser** in this environment (Chrome remote debugging unavailable; `DevToolsActivePort` missing). The `60 fps` budget at `2,000` stitches must be verified on a real mid-range laptop using the dev-only `<Stats />` overlay.
- **GLB hook:** `public/models/hook.glb` is not shipped; the procedural `LatheGeometry` fallback is active.
- **No physics:** Stitch geometry reflects logical topology and deterministic seeded micro-variation only.

## Payments & Multi-Vendor Settlement Limitations (v1)

- **Gateway:** Razorpay TEST mode only (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` stored exclusively in AWS Secrets Manager / SSM — never committed to git). No card data is ever received or stored by Crochet Studio AI.
- **Webhook verification & idempotency:** `backend/src/lib/razorpayWebhook.ts` verifies HMAC-SHA256 signatures with `timingSafeEqual` and guards against duplicate webhook replays via idempotency keys.
- **Multi-vendor settlement / payouts (NOT implemented in v1):** Automated split settlements and seller bank payouts (e.g., **Razorpay Route**) are **not** implemented in v1. Adding them later requires:
  1. Enabling Razorpay Route on the merchant account and completing seller KYC / linked-account onboarding.
  2. Storing encrypted/tokenized linked account IDs per vendor in DynamoDB.
  3. Attaching `transfers[]` (commission fee + seller share in integer paise) on order creation and handling payout/reversal webhooks.

## Adapter Separation

All external capabilities sit behind interfaces in `apps/web/src/services/interfaces.ts`:

- `auth` (`AuthService`)
- `data` (`DataService`)
- `ai` (`AIService`)
- `payments` (`PaymentService`)

When `VITE_DEMO_MODE=true`, `demoAdapters.ts` loads fixtures strictly from `apps/web/src/dev-fixtures/`. When `false`, `awsAdapters.ts` is selected.

## Security Principles

1. User identity is derived solely from verified Cognito JWT claims in API Gateway authorizer context — never from request bodies.
2. Every request payload is validated using shared Zod schemas on the backend.
3. Role AND ownership authorization are enforced on every protected endpoint.
4. No secrets in git; use `.env.example` and SSM/Secrets Manager in AWS.
5. No PII in CloudWatch logs.
6. Least-privilege IAM per Lambda function.
7. Monthly AWS Budgets alarm is defined in `backend/template.yaml`.
