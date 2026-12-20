# Crochet Studio AI

> Imagine it. Design it. Learn it. Crochet it.

An AI crochet ecosystem combining an **AI Design Studio**, **Pattern Studio** with a deterministic validation engine, **Pattern Library**, procedural **3D Crochet Studio**, **Learning Centre**, **Material Calculator**, and a multi-vendor marketplace with gifting, **My Projects**, **My Orders**, and **Seller Portal**.

## Workspace Layout

```text
apps/web          React + TypeScript (strict) + Vite + Tailwind CSS + shadcn/ui + R3F/Drei
packages/shared   Zod schemas, stitch definitions, pattern DSL types, order state machine, money utils
backend/          AWS SAM template.yaml, Lambda functions (Node.js/TS), tests
docs/             STATUS.md, ARCHITECTURE.md, DATA_MODEL.md, API.md
```

## Pinned Versions (Verified 2026-12-20)

| Package / Runtime | Exact Version | Notes |
| --- | --- | --- |
| Node.js | `v24.14.0` (`>=24.0.0`) | Current LTS installed locally |
| npm | `11.9.0` (`>=11.0.0`) | Workspaces enabled |
| `typescript` | `6.0.3` | Compatible with `typescript-eslint@8.76.0` (`<6.1.0`) |
| `react` / `react-dom` | `19.3.1` | Exact match |
| `three` | `0.187.0` | Procedural 3D engine (no physics engine) |
| `@react-three/fiber` | `9.8.2` | Peer: `react >=19 <19.4`, `three >=0.156` |
| `@react-three/drei` | `10.7.9` | Peer: `react ^19`, `three >=0.159`, `r3f ^9.0.0` |
| `tailwindcss` / `@tailwindcss/vite` | `4.3.5` | Vite 8 compatible |
| `vite` | `8.4.4` | Frontend bundler |
| `@vitejs/plugin-react` | `6.3.1` | Peer: `vite ^8.0.0` |
| `zod` | `4.6.7` | Shared frontend + Lambda validation |
| `vitest` | `5.1.2` | Unit testing |
| `eslint` / `@eslint/js` | `10.17.0` / `10.0.1` | Flat config |
| `typescript-eslint` | `8.76.0` | Peer: `eslint ^8.57 \|\| ^9 \|\| ^10`, `ts <6.1` |
| `eslint-plugin-react-hooks` | `7.1.1` | React hooks lint rules |
| `eslint-plugin-react-refresh` | `0.5.8` | Vite fast refresh lint rules |
| `lucide-react` | `1.94.0` | Icons |
| `react-router-dom` | `7.18.8` | Routing |
| `zustand` | `5.1.0` | Client UI state |
| `@tanstack/react-query` | `5.108.9` | Server state |
| `react-hook-form` / `@hookform/resolvers` | `7.94.0` / `7.0.24` | Forms & Zod resolvers |
| `radix-ui` | `1.9.1` | shadcn/ui primitives |
| `clsx` / `tailwind-merge` / `class-variance-authority` | `2.1.1` / `3.7.3` / `0.7.1` | Component styling utilities |
| `@fontsource/playfair-display` / `@fontsource/inter` | `5.3.1` / `5.3.2` | Self-hosted heading serif & body sans fonts |
| `prettier` | `3.10.3` | Code formatting (`npm run format`) |
| `esbuild` | `0.28.2` | Backend Lambda bundler |

## Getting Started

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

For local frontend development with demo fixtures (mock data only, never persisted in AWS):

```bash
# Copy .env.example to apps/web/.env.local (VITE_DEMO_MODE=true)
npm run dev
```

## Glossary

- **Seller Portal** (not "seller dashboard")
- **Pattern Studio** (create/edit/validate patterns)
- **Pattern Library** (saved patterns)
- **3D Crochet Studio** (procedural simulator)
- **AI Design Studio** (idea and image design)
- **My Projects** (active works in progress)
- **My Orders** (buyer order tracking & messaging)

## AWS Deployment Status

`backend/template.yaml` targets stack name `crochet-studio-dev` with a monthly AWS Budgets alarm, single-table DynamoDB, Cognito User Pool, HTTP API Gateway JWT authorizer, and the Phase 1 `/health` Lambda. **NOT YET DEPLOYED OR VERIFIED IN AWS.**
