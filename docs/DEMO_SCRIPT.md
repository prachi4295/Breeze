# Demo Script & Operations Guide — Crochet Studio AI

> **Tagline:** "Imagine it. Design it. Learn it. Crochet it."

## 5-Minute Walkthrough (Demo Mode: `VITE_DEMO_MODE=true`)

1. **0:00–0:45 — Landing Page (`/`)**
   - Show the headline, tagline, lazy-loaded procedural 3D crochet hero (or SVG poster fallback under reduced motion / no WebGL), How It Works, featured handmade products (`Sample` badges), local vendors, and independent creators.
2. **0:45–1:30 — Sign In & Dashboard (`/login` → `/dashboard`)**
   - Log in as Demo Customer (`buyer`), view the soft pastel personal workspace with quick actions, recent projects with progress bars, learning progress, and sample recommended supplies.
3. **1:30–2:30 — AI Design Studio (`/ai-design-studio`) & Pattern Studio (`/pattern-studio`)**
   - Submit a design idea (IP checkbox required; note the `"AI-generated"` and `"Demo Mock"` labels).
   - Open `Pattern Studio`, trigger a stitch count mismatch to show the deterministic validator catching it immediately, fix it, then click **Practise in 3D**.
4. **2:30–3:30 — 3D Crochet Studio (`/3d-crochet-studio`)**
   - Click **Run demo** to watch the real pure-TypeScript crochet topology graph build step by step (`chain 8` → `sc` row → row 2 → colour change → increase → stitch inspection).
   - Demonstrate the **keyboard-accessible stitch list** (Up/Down arrow keys) and toggle **Non-3D View**.
5. **3:30–4:15 — Learning Centre (`/learning-centre`) & Material Calculator (`/material-calculator`)**
   - Open any stitch lesson, launch the mini 3D stitch preview, and answer a quick quiz question.
   - Switch to `Material Calculator` and show per-colour metres & grams with the default `+10%` safety margin and exact INR integer paise cost.
6. **4:15–5:00 — Marketplace, Gift Order & Seller Portal**
   - Place a **mock** gift order in `/marketplace` (enable gift wrap +₹99.00, recipient name, gift note).
   - View it in `/my-orders` (note the `"Updates every ~10 seconds (polling)"` label).
   - Switch Demo Role to **Seller** in `/profile`, open **Seller Portal** (`/seller-portal`), inspect **Gift Orders**, print a **Price-Free Packing Slip**, accept the order, and reply to the buyer.

## Known Limitations

- **Messaging is polling-based:** v1 polls roughly every 10 seconds while a conversation is open; WebSockets are not enabled.
- **No multi-vendor payouts:** Automated split settlements (e.g., Razorpay Route) are **not** implemented in v1.
- **Payments are TEST-mode / mocked:** No live Razorpay keys are configured; demo checkout places mock orders without charging real money.
- **AI outputs may be imperfect:** All generated patterns pass through the deterministic validator (`validateDslPattern`) before being marked valid; unvalidated attempts are labeled `INVALID`.
- **Optional GLB hook not bundled:** `public/models/hook.glb` is absent, so the procedural `LatheGeometry` hook fallback renders with a console warning.
- **AWS deployment pending:** `backend/template.yaml` passes `sam validate --lint` and `sam build`, but is **NOT yet deployed** (awaiting a configured non-root AWS CLI profile, region, and budget alert email).

## Deploy, Rollback & Teardown Commands

```powershell
# 1. Configure a non-root dev profile (never use root credentials)
aws configure --profile crochet-dev
aws sts get-caller-identity --profile crochet-dev

# 2. Validate, build, and deploy backend to crochet-studio-dev
cd backend
sam validate --lint
sam build
sam deploy --profile crochet-dev --region <your-region> `
  --parameter-overrides "Stage=dev AllowedOrigins=http://localhost:5173 BudgetLimitUSD=10 BudgetAlertEmail=<your-email>"

# 3. Rollback (if a deploy fails or needs reverting)
aws cloudformation rollback-stack --stack-name crochet-studio-dev --profile crochet-dev --region <your-region>

# 4. Full teardown (clean up all stack resources)
sam delete --stack-name crochet-studio-dev --profile crochet-dev --region <your-region>
```

**Frontend Hosting (AWS Amplify Hosting — frontend only):**
- Connect the Git repository in Amplify Console, set the app root to `apps/web`, configure `VITE_DEMO_MODE`, `VITE_API_BASE_URL`, `VITE_COGNITO_REGION`, `VITE_COGNITO_USER_POOL_ID`, and `VITE_COGNITO_CLIENT_ID` in the console (never commit them), and add the Amplify URL to `AllowedOrigins`. Do **not** enable Amplify Gen 2 backend.

## Estimated Monthly AWS Cost (Dev Stack — Rough Estimate)

| Service | Idle (0 traffic) | Light Demo Load |
| --- | --- | --- |
| DynamoDB (on-demand) | ~\$0.00 | <\$0.50 |
| API Gateway HTTP API + Lambda | ~\$0.00 (free tier) | <\$0.50 |
| Cognito User Pool (<50k MAU) | \$0.00 (free tier) | \$0.00 |
| S3 private bucket (<1 GB) | <\$0.05 | <\$0.10 |
| CloudWatch Logs (14-day retention) | <\$0.05 | <\$0.50 |
| AWS Budgets (first 2 budgets) | \$0.00 | \$0.00 |
| **Bedrock (if enabled)** | \$0.00 | Usage-based (~\$1–\$5 depending on calls/images) |
| **Total (excluding optional WAF)** | **<\$0.15 / month** | **~\$1–\$6 / month** |

Confirm the monthly **\$10 USD** AWS Budgets email alert after deploying `crochet-studio-dev` by clicking the subscription link sent to `BudgetAlertEmail`.
