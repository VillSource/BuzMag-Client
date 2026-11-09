# BuzMag — Agent Instructions

## Read order (do not scan)

1. `skills/buzmag-project/DIGEST.md` — compact operational digest (~1.5k tokens).
2. Only the reference/source files that digest routes you to.
3. `skills/buzmag-project/SKILL.md` — full skill, for architecture changes or when the digest is insufficient.
4. `docs/ARCHITECTURE.md` — only for cross-zone architecture.

Never crawl `node_modules`, `dist`, screenshots or unrelated modules. Use targeted grep/glob.
The full skill is canonical if the digest conflicts.

## Non-negotiables

1. Vite + React 19 + TanStack Router. No Next.js, SSR, Remix or alternate router.
2. Clean URLs: never put tenant, locale, token or impersonation in the path. Use `http-client.ts` headers.
3. URL state uses typed search (`normalizeWorkspaceSearch`). Views replace; drill-downs push.
4. Navigation is data-driven from contracts/fixtures; never hardcode menus.
5. `src/modules/*` imports only `@/core/*`; no cross-module imports.
6. Zustand owns shared state; persist only preferences; navigation memory is RAM-only.
7. Query keys include tenant, language and effective user.
8. Filter nav by CASL + flags; guard pages/actions with `AccessGuard` / `<Can>`.
9. Semantic theme tokens + rem spacing; no tenant palettes or second design system.
10. Keep desktop (`lg:flex`) and mobile (`lg:hidden`) twins functional.
11. Keep error boundaries and tenant-scoped draft keys.
12. Strict TypeScript: no `any`, no TODO stubs.

## Commands

~~~bash
npm run typecheck
npm run build
npm run skill:check
npm run dev        # http://127.0.0.1:5173
~~~

Node 22.6+ (Node 24 recommended). Vite uses the native config loader.

## Definition of done

- typecheck and build pass
- affected route verified at desktop 1440×980 and mobile 390×844
- deep links/history, tenancy, access and theme/density checked
- docs/ADR updated when behavior changed
- report files, invariants, commands and unverified items

## Known gaps

Mock API by default; five reference pages; OIDC env-driven; no Kubb generator; no React Activity;
module boundaries conventional. Ask before inventing contracts, permissions, flags or routes.
