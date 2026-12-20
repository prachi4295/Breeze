# Credits & Licences — Crochet Studio AI

## Self-Hosted Fonts (No External CDN)

| Font | Package | Licence |
| --- | --- | --- |
| Playfair Display | `@fontsource/playfair-display@5.3.1` | SIL Open Font License 1.1 (OFL-1.1) |
| Inter | `@fontsource/inter@5.3.2` | SIL Open Font License 1.1 (OFL-1.1) |

## Core Libraries

| Library | Licence |
| --- | --- |
| React / React DOM | MIT |
| Vite / Vitest | MIT |
| TypeScript | Apache-2.0 |
| Tailwind CSS | MIT |
| Radix UI (`radix-ui`) | MIT |
| Lucide React (`lucide-react`) | ISC |
| Three.js | MIT |
| `@react-three/fiber` / `@react-three/drei` | MIT |
| React Router (`react-router-dom`) | MIT |
| Zustand | MIT |
| TanStack Query | MIT |
| React Hook Form / `@hookform/resolvers` | MIT |
| Zod | MIT |
| Prettier / ESLint | MIT |
| esbuild | MIT |

## Visual Assets

- Subtle crochet wave background texture and dashed divider in `apps/web/src/styles/texture.css` are original inline CSS/SVG patterns created for this project (no external assets).
- `apps/web/src/features/design-studio/YarnBallPoster.tsx`: original procedural SVG coiled yarn ball poster illustration (placeholder fallback for no-WebGL / reduced-motion / loading).
- `apps/web/src/features/design-studio/HeroYarnScene.tsx`: original procedural Three.js / R3F coiled yarn ball (`TubeGeometry` along `CatmullRomCurve3`) — placeholder replaced by the real crochet engine in Prompt 4.
- No stock photos or external font/icon CDNs are bundled.
