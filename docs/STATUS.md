# Project Status — Crochet Studio AI

Last updated: 2026-12-20

## Current Phase

**Phase 7 — AWS Wiring, Auth & Hardening** (Local prep complete; awaiting AWS region, named dev CLI profile, and `aws`/`sam` CLI install to deploy `crochet-studio-dev`. **NOT VERIFIED IN AWS.**)

## Completed Modules

- **Phase 1 — Foundation & Shell:**
  - Monorepo npm workspaces (`apps/web`, `packages/shared`, `backend`, `docs`).
  - Exact dependency version pinning recorded in `README.md`.
  - `packages/shared`: INR integer-paise money utils, US stitch definitions, pattern DSL schemas, order state machine + unit tests.
  - `apps/web`: WCAG AA pastel design system, shadcn/ui primitives, service adapter interfaces (`auth`, `data`, `ai`, `payments`), `VITE_DEMO_MODE=true` separation, accessible `AppShell`.
  - `backend/template.yaml`: single-table DynamoDB, Cognito User Pool, HTTP API JWT authorizer, CloudWatch log group, `/health` Lambda, monthly AWS Budgets alarm.
- **Phase 2 — Pattern Studio, Pattern Library, My Projects & Deterministic Validation Engine:**
  - `packages/shared/src/validator.ts`: deterministic plain-text crochet notation parser (`parsePatternText`) and stitch topology validator (`validatePatternPart`, `validatePattern`) + Vitest unit tests.
  - `packages/shared/src/project.ts`: `CrochetProjectSchema` and `ProjectStatusSchema`.
  - `apps/web/src/pages/PatternStudioPage.tsx`: live editor, real-time validation report, row topology table, save to Pattern Library, start project, link to 3D Crochet Studio.
  - `apps/web/src/pages/PatternLibraryPage.tsx`: search/filter, validation badges, edit, start project, delete.
  - `apps/web/src/pages/MyProjectsPage.tsx`: row counter progress tracker, completion status.
  - `backend/src/handlers/validatePattern.ts`: stateless deterministic validation Lambda validated with shared Zod schemas + Vitest unit tests.
- **Phase 3 — 3D Crochet Studio:**
  - `apps/web/src/features/studio3d/proceduralLayout.ts`: pure procedural 3D stitch coordinate generator (`spiral`, `round`, `flat`) with zero physics engine + Vitest unit tests.
  - `apps/web/src/features/studio3d/CrochetScene3D.tsx`: React Three Fiber + Drei procedural twisted-loop yarn scene, optional procedural crochet hook prop, OrbitControls respecting `prefers-reduced-motion`.
  - `apps/web/src/pages/CrochetStudio3DPage.tsx`: step-by-step playback, yarn color swatches, stitch inspector, WebGL error boundary, and full accessible non-3D stitch map fallback.
- **Phase 4 — Learning Centre & Material Calculator:**
  - `packages/shared/src/materials.ts`: deterministic yarn weight specs, yardage/buffer/skein estimator, hook size recommendations, and exact INR integer paise cost calculation + Vitest unit tests.
  - `apps/web/src/pages/LearningCentrePage.tsx`: category-filtered US stitch guide built from shared definitions with local-session practice checklist.
  - `apps/web/src/pages/MaterialCalculatorPage.tsx`: interactive yardage, skein, hook size, and exact INR integer paise cost calculator.
- **Phase 5 — AI Design Studio & AI Pattern Generator:**
  - `packages/shared/src/ai.ts`: `AiDesignRequestSchema` and `AiDesignResultSchema`.
  - `apps/web/src/services/demoAdapters.ts`: deterministic MOCK demo generator (clearly labeled NOT AWS Bedrock) gated behind `VITE_DEMO_MODE=true`.
  - `apps/web/src/pages/AiDesignStudioPage.tsx`: prompt composer, color palette, real-time deterministic validation badge, save to Pattern Library, link to 3D Crochet Studio.
  - `backend/src/handlers/aiGeneratePattern.ts`: Cognito JWT-guarded, Zod-validated Bedrock Lambda stub returning `503` until Phase 7 deployment + unit tests.
- **Phase 6 — Multi-Vendor Marketplace, Gifting, My Orders & Seller Portal:**
  - `packages/shared/src/marketplace.ts`: Zod schemas for listings, gift options, order messages, orders, and `GIFT_WRAP_FEE_PAISE` (`9900` = ₹99.00).
  - `apps/web/src/pages/MarketplacePage.tsx`: multi-vendor catalog, category filters, gift wrap & note options, exact INR integer paise total, demo mock checkout.
  - `apps/web/src/pages/MyOrdersPage.tsx`: buyer order tracking, role-gated transitions via shared order state machine, gift note view, order messaging thread.
  - `apps/web/src/pages/SellerPortalPage.tsx`: listing pause/activate toggle, role-gated seller fulfillment transitions, buyer reply thread.
- **EC2 + RDS (PostgreSQL) + S3 Backend Server (`backend/src/server/`):**
  - `backend/db/schema.sql`: complete PostgreSQL schema (users, patterns, projects, learning_progress, seller_applications, products, orders, order_status_history, order_messages, notifications, rate_limits) using `BIGINT` integer paise (`currency = 'INR'`).
  - `backend/src/server/security.ts` + `security.test.ts`: pure `node:crypto` `scrypt` password hashing & HS256 JWT sign/verify (`timingSafeEqual`).
  - `backend/src/server/index.ts`: lightweight `node:http` + `pg` API server (`/health`, `/auth/signup`, `/auth/login`, `/me`, `/patterns/validate`, `/projects`, `/marketplace/products`, `/seller-applications`, `/admin/seller-applications/:id/approve`).
  - `backend/deploy/nginx.conf.example` & `backend/deploy/EC2_RDS_S3_SETUP.md`: complete setup guide using **only** EC2, RDS, and S3.
  - **NOT DEPLOYED / NOT VERIFIED ON AWS EC2/RDS** (awaiting user's EC2/RDS instance & `DATABASE_URL`).
- **Final Audit, Demo Script & Seed Script:**
  - `docs/DEMO_SCRIPT.md`: 5-minute walkthrough, known limitations list, exact SAM deploy/rollback/`sam delete` commands, Amplify Hosting frontend-only guide, and monthly AWS cost estimate.
  - `backend/scripts/seedDemo.ts`: dry-run demo seed item generator (`DEMO_FIXTURE` labelled).
  - Security checks: PII log scan clean (all backend logging goes through redacting `logger.ts`), `npm audit --omit=dev` returned **0 vulnerabilities**, S3 blocks all 4 public flags, IAM policies least-privilege (logs only).
  - Bundle size: `index` `729.09 kB` (gzip `219.19 kB`), lazy `CrochetSimulatorScene` `999.54 kB` (gzip `269.29 kB`), `index.css` `50.43 kB` (gzip `8.68 kB`).
- **AWS SAM Local Validation (`sam validate --lint` & `sam build` PASSED):**
  - Detected `aws-cli/2.44.5` and `SAM CLI, version 1.175.0`.
  - `sam validate --lint` in `backend/`: **PASS** (`template.yaml is a valid SAM Template`).
  - `sam build` in `backend/`: **PASS** (`Build Succeeded` -> `.aws-sam\build\template.yaml`).
  - `aws configure list-profiles`: empty — no AWS CLI profile is configured yet. **Still NOT DEPLOYED / NOT VERIFIED IN AWS.**
- **Gifting, Privacy Guards, Polling Messaging & In-App Notifications:**
  - `docs/DATA_MODEL.md` updated first with `GIFT`, `CONV`, `MSG`, `ATT` (JPEG/PNG/WebP, max `5 MB`, EXIF stripped, private S3), and `NOTIF` keys (`ttl` 90 days; in-app always, SES email only if verified & out of sandbox).
  - `packages/shared/src/gifting.ts` + `gifting.test.ts`: full `GiftDetailsSchema`, `sanitizeGiftMessage`, `canEditGiftDetails` (only before `preparing`), `validateRequestedDeliveryDate` (against lead time; request only), and `proposeWrappingAlternative` (`awaiting_customer_response`, never silently raises price).
  - `backend/src/lib/giftingAuthz.ts` + `giftingAuthz.test.ts`: recipient address/contact redaction (hidden from Seller B, other customers, anonymous callers, list endpoints, and pre-acceptance sellers), conversation RBAC (customer, order seller, `support` group only), and attachment MIME/size validation.
  - `MyOrdersPage.tsx`: visible `"Updates every ~10 seconds (polling)"` note.
  - `SellerPortalPage.tsx`: added **Gift Orders** tab with `"Print Price-Free Packing Slip"` action.
  - **NOT VERIFIED IN AWS:** End-to-end live AWS gift order acceptance test (DynamoDB items, S3 attachment object, Razorpay test payment, SES email status).
- **Simulator Document Versioning, AWS ProjectStorage Adapter & My Projects Upgrades:**
  - `packages/shared/src/crochet/migration.ts` + `migration.test.ts`: v1 → v2 simulator document envelope (`docVersion: 2`, `designId`, `patternIds`, `graph`, `materialsEstimate`, `progressPct`, `thumbnailKey`, `storageHint: 'dynamodb_inline' | 's3_object'` at `300 KB` threshold) + migration tests.
  - `apps/web/src/services/projectStorage.ts`: replaced stub with `AwsProjectStorage` calling `/projects/{id}/simulator` via `apiRequest` (fails honestly when `VITE_API_BASE_URL` is unset). `LocalStorageProjectStorage` retained for `VITE_DEMO_MODE=true`.
  - `apps/web/src/pages/MyProjectsPage.tsx`: added **Open in 3D**, **Duplicate**, and **Estimate Yarn** cross-module actions.
  - **NOT VERIFIED IN AWS:** Live S3/DynamoDB storage, thumbnail upload, and end-to-end AWS cross-module persistence (awaiting `aws`/`sam` CLI install, region, and dev profile).
- **Fulfillment Order Model, 12-Status State Machine & Razorpay Helpers (Test Keys NOT Supplied):**
  - `packages/shared/src/fulfillmentOrders.ts` + `fulfillmentOrders.test.ts`: 12 statuses (`pending`, `accepted`, `rejected`, `awaiting_customer_response`, `confirmed`, `preparing`, `gift_wrapping`, `ready_for_pickup`, `ready_for_dispatch`, `dispatched`, `delivered`, `cancelled`), product snapshot line items, integer paise totals, nullable `giftDetails` (reserved for Prompt 12), immutable `statusHistory`, and strict post-`dispatched` lock (only `delivered` allowed).
  - `backend/src/lib/razorpayWebhook.ts` + `razorpayWebhook.test.ts`: HMAC-SHA256 webhook signature verification (`timingSafeEqual`), idempotent replay guard, and conditional stock decrement (`stock >= qty`) to prevent overselling.
  - Multi-vendor settlement/payout (Razorpay Route) documented as **NOT implemented in v1** in `docs/ARCHITECTURE.md`.
  - **PAUSED FOR RAZORPAY TEST KEYS:** No live Razorpay order/checkout/webhook calls were run or simulated as real payments.
- **Seller Onboarding, Admin Approval, Product CRUD Authz & Seller Portal Shell:**
  - `packages/shared/src/seller.ts`: `SellerApplicationSchema`, `StoreTypeSchema`, `ProductCrudSchema` (integer paise INR, stock, lead time, customisation options, gift wrap toggle & price).
  - `backend/src/handlers/sellerAuthz.ts` + `sellerAuthz.test.ts`: enforces customer-only seller application (never self-grants role), admin-only approval (`403` for customer/seller), and seller role + strict ownership check (`403` when Seller A targets Seller B's product).
  - `apps/web/src/pages/MarketplacePage.tsx`: added search by title, description, or vendor name.
  - `apps/web/src/pages/SellerPortalPage.tsx`: tabbed shell (`Seller Overview`, `Products & Inventory`, `Store Settings`) with disabled future sections showing `"Coming in Phase X"` tooltips.
- **Learning Centre (8 Original Lessons + Mini 3D Preview) & Material Calculator Upgrade:**
  - `packages/shared/src/learning.ts` + `learning.test.ts`: 3 courses, 8 original lessons (holding hook & yarn, slip knot, chain, sc, dc, magic ring, inc/dec, reading patterns) with quizzes and pure idempotent progress helpers (`markLessonCompleted`, `computeLearningProgressPct`).
  - `apps/web/src/pages/LearningCentrePage.tsx`: skill-level filters, lesson viewer with embedded lazy-loaded mini `CrochetSimulatorScene` showing the taught stitch, interactive quiz, and local progress persistence (DynamoDB sync pending deployment).
  - `packages/shared/src/materials.ts` + `materials.test.ts`: default `+10%` editable safety margin, grams & metres output, notions list, and `splitYarnByColour`.
  - `apps/web/src/pages/MaterialCalculatorPage.tsx`: clearly labeled `"Estimate"`, per-colour metres & grams breakdown, formula & assumptions documented, and `"Find these supplies"` link to `/marketplace`.
- **Pattern DSL, Deterministic Validator & Compiler (Prompt 7):**
  - `packages/shared/src/patternDsl.ts`: full Zod-validated DSL (`metadata`, `materials`, `abbreviations`, `sections`, structured items/groups), conventional text parser (`"R3: (sc, inc) x 6 [18]"`) & formatter round-trip, deterministic validator checking declared vs actual counts, impossible increases/decreases, missing materials, assembly notes, colour continuity, sequential rounds, compiler to 3A simulator commands/graph (`compileSectionToCommands`, `compileSectionToGraph`), and `GOLDEN_TEDDY_BEAR_PATTERN`.
  - `packages/shared/src/patternDsl.test.ts`: **23 unit tests** (parser round-trip, golden teddy bear validation & 3D graph compilation, valid shapes, count mismatches, impossible inc/dec, missing materials, assembly notes, colour continuity, invalid syntax).
  - `backend/src/lib/patternRetry.ts` + `patternRetry.test.ts`: auto-retry up to 2 times feeding back exact validator errors; returns `status: 'INVALID'` with errors visible if still invalid (never presents unvalidated patterns as verified).
  - `PatternStudioPage.tsx`: added **Export Printable / PDF** and **Practise in 3D** (compiles pattern into 3D Crochet Studio).
  - `PatternLibraryPage.tsx`: added **Duplicate** action.
- **AI Design Studio Async Jobs & Safety (`POST /designs`, `GET /designs/{id}` — Bedrock NOT VERIFIED IN AWS):**
  - `packages/shared/src/designs.ts`: `CreateDesignRequestSchema` (length limits, IP ack), `DesignRecordSchema` (`aiGenerated: true`), and `canTransitionDesignJob`.
  - `backend/src/lib/promptSafety.ts`: delimiter-based prompt-injection wrapper (treats user prompt strictly as data).
  - `backend/src/handlers/designs.ts` + `designs.test.ts`: JWT-guarded async job creation & polling stub, per-user daily quota enforcement via `enforceRateLimit`, configurable primary/secondary Bedrock regions (`BEDROCK_REGION`, `BEDROCK_IMAGE_REGION`), zero-PII cost logging metadata.
  - `apps/web/src/pages/AiDesignStudioPage.tsx`: React Hook Form + Zod form, IP notice + report button, palette swatches, polling state UI, gallery labeled `"AI-generated"`, save to `My Projects`, and disabled `"Generate pattern from this design"` button with Prompt 7 tooltip.
  - **Bedrock model availability / Guardrails / live call:** **NOT VERIFIED IN AWS** (`aws` CLI not installed; no region/profile provided). If image generation is unavailable in your primary region (e.g., `ap-south-1`), set `BEDROCK_IMAGE_REGION` to a secondary region that supports image models — note this adds cross-region latency (~100–300ms) and cross-region data-residency egress considerations.
- **AWS Data Model, Cognito Adapter & Rate Limiting (NOT VERIFIED IN AWS — paused awaiting region + dev CLI profile):**
  - `docs/DATA_MODEL.md`: complete single-table DynamoDB access patterns (users, projects, designs, patterns, vendors, products, orders, order status history, gift details, conversations, messages, attachments, notifications, learning progress, rate-limit buckets), cursor pagination, conditional writes, and optional AWS WAF cost note.
  - `packages/shared/src/profile.ts`: `UserProfileUpdateSchema` and `PaginationQuerySchema`.
  - `backend/src/lib/rateLimit.ts`: atomic per-user fixed-window rate limiter helper + unit test.
  - `backend/src/handlers/me.ts`: `GET /me` and Zod-validated `PUT /me` (JWT `sub` identity only; returns `503` on PUT until DynamoDB is deployed) + unit tests.
  - `apps/web/src/services/cognitoAuth.ts`: `CognitoAuthService` adapter structure wired into `awsAdapters.ts`.
  - **NOT DEPLOYED / NOT VERIFIED IN AWS** — awaiting AWS region, named dev CLI profile, budget alert email, and local `aws`/`sam` CLI install.
- **3D Crochet Studio Wired & Landing Hero Upgraded:**
  - `apps/web/src/pages/CrochetStudio3DPage.tsx`: full controls panel (stitch type, count, rows/rounds, yarn thickness, colour picker + presets, construction mode + shape profile, Generate, Add Row/Round, Add Increase, Add Decrease, Change Colour scoped `stitch`/`row`/`from_here`, Undo, Redo, Reset), hover highlight, click select, detailed Stitch Inspector, **keyboard-accessible stitch list** (Up/Down arrow keys), `"Run demo"` guided walkthrough mutating the real topology graph step by step, and Save/Load via `ProjectStorage`.
  - `apps/web/src/services/projectStorage.ts`: `ProjectStorage` interface with `LocalStorageProjectStorage` (demo mode) and `AwsProjectStorageStub` (Prompt 11).
  - `apps/web/src/pages/LandingPage.tsx`: replaced coiled yarn placeholder hero with lazy-loaded real `CrochetSimulatorScene` (preserving `YarnBallPoster` fallback for loading, no-WebGL, and `prefers-reduced-motion`).
  - `apps/web/src/features/crochet-simulator/smoke.test.ts`: Vitest smoke test covering load, generate, add row, stitch count change, undo/redo, increase, colour scope, and `ProjectStorage`.
  - **NOT VERIFIED:** Playwright browser smoke test and live measured FPS (Playwright is not installed and Chrome remote debugging is unavailable).
- **3D Crochet Rendering Engine (`apps/web/src/features/crochet-simulator/`):**
  - Separate modules: `layout.ts`, `yarnPath.ts`, `yarnGeometry.ts`, `materials.ts`, `instancing.ts`, `simulatorStore.ts`, `HookProp.tsx` (`LatheGeometry` fallback + warning when `/models/hook.glb` is absent), `CrochetSimulatorScene.tsx` (row-merged meshes, incremental `RowMeshCache`, OrbitControls, dev-only `<Stats />`).
  - `simulator.test.ts`: 6 unit tests covering 20×10 flat swatch layout, sphere wrapping, `TubeGeometry` attributes + LOD degradation, `mergeRowGeometries` disposal, `RowMeshCache` incremental rebuild, and `groupForInstancing`.
  - `docs/ARCHITECTURE.md` updated with Blender GLB authoring guide and rendering limitations.
  - **NOT VERIFIED:** Live visual inspection of 20×10 swatch / sphere and measured FPS (Chrome remote debugging unavailable).
- **Pure Crochet Topology Core (`packages/shared/src/crochet/` — NO Three.js imports):**
  - `stitchDefs.ts`: data-driven definitions for `chain`, `slip_stitch`, `single_crochet`, `half_double_crochet`, `double_crochet`, `increase`, `decrease`, `magic_ring` with symbolic `yarnPath` waypoints.
  - `graph.ts`: immutable `CrochetGraph`, `StitchNode`, `RowMeta`, `TargetShapeProfile`, and strict `validateGraph()` throwing `CrochetTopologyError`.
  - `operations.ts`: pure immutable `startChain`, `startMagicRing`, `addRow`, `addRound`, `buildFromShapeProfile` (`cylinder`/`sphere`/`cone`), `addIncrease`, `addDecrease`, `changeColour`, and serialisable `CommandHistory` (`applyCommand`, `undo`, `redo`).
  - `serialization.ts`: versioned `toJSON` / `fromJSON` with Zod schema & topology validation.
  - `crochet.test.ts`: 10 Vitest unit tests covering chain, sc row links, alternating direction, inc/dec, sphere profile `[6,12,18,24,24,24,18,12,6]`, cylinder/cone profiles, colour scopes, undo/redo, invalid graph rejection, and JSON round-trip.
  - `docs/ARCHITECTURE.md` updated with topology model design and limitations. Rendering files untouched.
- **Landing Page & Personal Workspace Dashboard (Prompt 2):**
  - `apps/web/src/features/design-studio/HeroYarnScene.tsx`: lazy-loaded procedural R3F coiled yarn ball (`TubeGeometry` along `CatmullRomCurve3`, placeholder replaced in Prompt 4).
  - `apps/web/src/features/design-studio/YarnBallPoster.tsx`: original procedural SVG poster fallback (loading / no-WebGL / `prefers-reduced-motion`).
  - `apps/web/src/pages/LandingPage.tsx`: Hero with CTAs, How It Works (6 steps), studio previews, featured handmade products, local vendors, independent creators, sample testimonials (`"Sample content"`), and final CTA. Fixture sections strictly gated behind `VITE_DEMO_MODE=true` with `"Sample"` badges.
  - `apps/web/src/pages/DashboardPage.tsx`: soft pastel personal workspace with welcome, profile summary, quick actions, recent projects with thumbnails & progress bars, learning progress, recent patterns, current orders, recommended products, and empty/loading/error states.
  - `awsAdapters.ts` `dashboard.getSummary()` returns empty workspace data (no fake stats presented as real activity).
  - `CREDITS.md` updated with procedural illustration provenance.
- **AWS Infrastructure Skeleton (`backend/` — NOT DEPLOYED):**
  - `backend/template.yaml`: parameterized SAM template (`Stage`, `AllowedOrigins`, `BedrockRegion`, `BedrockModelId`, `BudgetLimitUSD`, `BudgetAlertEmail`), Cognito User Pool + SPA client (no secret) + groups (`customer`, `seller`, `support`, `admin`, no custom role attribute), DynamoDB single table (`PK`, `SK`, `GSI1PK/SK`, `GSI2PK/SK`, on-demand, PITR, TTL, SSE), private S3 media bucket (public access blocked, SSE, CORS, lifecycle), HTTP API with Cognito JWT authorizer + CORS + throttling, `GET /health` + `GET /me` Lambdas (Node 24 LTS, explicit log groups, least-privilege IAM, CloudWatch error alarms), and AWS Budgets alarm.
  - `backend/samconfig.toml`: account-free SAM config template.
  - `backend/src/lib/`: `auth.ts` (`cognito:groups` extraction & role/ownership guards), `http.ts` (`HttpError`, `jsonResponse`, `errorResponse`, `parseJsonBody` with shared Zod schemas), `logger.ts` (PII-safe structured JSON logger) + unit tests.
  - `backend/src/handlers/me.ts`: authenticated `GET /me` handler + unit tests.
  - `docs/DATA_MODEL.md`: updated with placeholder access-pattern headings for Prompt 5+.
  - `.env.example`: updated with empty backend/Bedrock/budget placeholders.
  - **NOT DEPLOYED and NOT VERIFIED IN AWS** (`sam` CLI is not installed locally).
- **Frontend Foundation Refresh (Prettier, Fontsource, Design System, Auth Shell):**
  - Added Prettier (`3.10.3`, `.prettierrc.json`, `.prettierignore`, `format` scripts).
  - Self-hosted **Playfair Display** (`@fontsource/playfair-display@5.3.1`) and **Inter** (`@fontsource/inter@5.3.2`) — zero external font CDNs.
  - Added requested folder layout under `apps/web/src/` (`app/`, `routes/`, `components/{common,layout,dashboard}`, `features/*`, `hooks/`, `types/`, `utils/`, `styles/`).
  - Added reusable design system components (`Input`, `Select`, `Dialog`, `Tabs`, `ToastViewport`, `Skeleton`, `EmptyState`, `ErrorState`, `ProgressBar`) + subtle inline CSS/SVG crochet texture + dev-only `/dev/design-system` showcase route.
  - Upgraded `AuthService` (with `DemoAuthService` supporting sign-in, sign-up, onboarding, profile update, role switching between customer/`buyer` and `seller`), added `DashboardService` + `DemoDashboardService`, `useAuthStore`, and `RequireAuth` / `RequireRole` guards.
  - Added `LandingPage`, `LoginPage`, `SignupPage`, `OnboardingPage`, `DashboardPage` (loading/empty/error states), and `ProfilePage`. Sidebar shows `Seller Portal` **only** for `seller` role.
  - Added `CREDITS.md`. Note: `AGENTS.md` was not present in the workspace root.
  - `backend/src/lib/auth.ts`: verified Cognito JWT identity extraction (`sub`, `custom:role` defaulting to least-privileged `buyer`), role check, and owner/admin helper + unit tests.
  - `backend/template.yaml`: wired `/patterns/validate` and JWT-protected `/ai/generate-pattern` routes with explicit 14-day CloudWatch log groups and least-privilege IAM policies (plus existing single-table DynamoDB, Cognito User Pool, HTTP API authorizer, and monthly AWS Budgets alarm).
  - `apps/web/src/services/httpClient.ts`: typed HTTP client for `awsAdapters.ts` that attaches Cognito JWT Bearer tokens and fails honestly when `VITE_API_BASE_URL` is unset.

## Mocks, Placeholders & Incomplete Items

- `apps/web/src/dev-fixtures/demoData.ts`: Mock user, patterns, and projects used ONLY when `VITE_DEMO_MODE=true`.
- `apps/web/src/services/demoAdapters.ts`: In-memory demo session mutations (NOT persisted in AWS); AI and payment adapters report unavailable until Phases 5–6.
- `apps/web/src/services/awsAdapters.ts`: Stubbed AWS adapters (no live AWS calls until Phase 7).
- `backend/template.yaml`: **NOT VERIFIED IN AWS** (no `aws` or `sam` CLI installed locally).
- All navigation routes in `AppShell` now render dedicated pages.

## Upcoming Phases

- **Phase 7:** Full AWS wiring (Cognito JWT auth, DynamoDB CRUD, S3 uploads, Bedrock model access, CloudWatch, IAM audit).
