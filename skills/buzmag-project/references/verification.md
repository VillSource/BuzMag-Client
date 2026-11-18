# BuzMag Verification

## Prerequisites

- **Node.js 22.6+** (Node 24 recommended) — required for Vite `--configLoader native`.
- **npm** (or pnpm).
- Optional: Google Chrome for headless CDP verification.

## Core Commands

```bash
npm run typecheck     # strict tsc --noEmit (TypeScript 7)
npm run build         # typecheck + Vite production bundle
npm run skill:check   # validate skills, adapters, memory links & token budgets
npm run api:generate  # regenerate Kubb client/types/zod/hooks from openapi/v1.json
npm run dev           # http://127.0.0.1:5173
npm run preview       # http://127.0.0.1:4173
```

## Minimum Release Checklist

1. `npm run typecheck` passes cleanly (0 errors, no `any`, no unused locals/params).
2. `npm run build` succeeds.
3. `npm run skill:check` passes if docs, skills, or memory files changed.
4. Direct deep link opens cleanly (`/$moduleId/$menuId?tab=...`) with clean URL (no tenant/locale in path).
5. Browser Back behaves cleanly:
   - view/tab/filter/search switches replace history (no Back clutter)
   - `inspectId` drawer pushes history and closes on Back
6. Per-module RAM navigation memory restores on module switch and clears on hard refresh.
7. CASL permissions & feature flags filter navigation and gate actions across `admin` / `controller` / `viewer` + impersonation.
8. Light/dark themes and `comfortable` / `normal` / `compact` density render without clipping.
9. Both desktop (`1440x980`) and mobile (`390x844`) viewports render cleanly with zero console errors.
10. Tier 3 Memory (`docs/memory/*`) and `references/repo-map.md` updated if modules, contracts, decisions, or quirks changed.

## Automated CDP Scripts

Start Chrome with remote debugging outside the repository (`$env:TEMP`) so Vite does not loop HMR:

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --no-sandbox --disable-crash-reporter --hide-scrollbars --remote-debugging-port=9333 --user-data-dir="$env:TEMP\buzmag-cdp" --window-size=1440,980 "about:blank"
```

With `npm run dev` (5173) or `npm run preview` (4173) running:

```bash
node scripts/functional.mjs
node scripts/capture.mjs
node scripts/verify-production.mjs
```

## Troubleshooting

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| Vite restarts in loop | Chrome profile or screenshots inside repo | Keep `--user-data-dir` in `%TEMP%` and check `vite.config.ts` ignores |
| Build fails on config load | Node < 22.6 without native TS loader | Upgrade to Node 22.6+ / Node 24 |
| Stale tenant data in Kubb query | Calling raw `useX` hook without tenant scope | Wrap `*QueryOptions` with `scopedQueryOptions(scope, ...)` |
| Edit dialog loses restored draft | Server query hydration overwrote IndexedDB draft | Use `useOrgAutoDraft` (`restoredKeyRef` guard) |
| Duplicate browser history entries | `replace: false` used for tabs/filters | Use `replace: true` for views; reserve `false` for `inspectId` |
| `@/` path error in TS 7 | `baseUrl` or broken path alias | Keep `"paths": { "@/*": ["./src/*"] }` in `tsconfig.json` |
