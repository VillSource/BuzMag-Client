---
title: BuzMag Digest
aliases:
  - BuzMag Fast Path
tags:
  - buzmag
  - agent-skill
  - digest
  - moc
status: active
updated: 2026-11-09
---

# BuzMag Digest — Fast Path

> [!info] How to use this note
> This is the compact operational digest of BuzMag: enough to make correct changes without
> loading the full skill. Read it first. If it conflicts with `SKILL.md` or
> `references/`, the full skill wins.

## 1. Project

- **Vite + React 19 + TypeScript SPA** for ERP operations. No Next.js, SSR, Remix or alternate router.
- Desktop: VS Code-style Mini Rail, sectioned sidebar, breadcrumb/Cmd-K top bar.
- Mobile: Material Design 3 floating dock, 2-line section selector, scrollable tabs.
- Backend owns modules, menus, permissions, flags, branding and locale; the client renders the contract.
- Mock API by default. Reference pages: Dashboard, Accounting invoices, Inventory stock, HRM people, Sales pipeline.
- Other authorized menus render the contract fallback view.

## 2. Bootstrap in 60 seconds

~~~text
OIDC or mock auth
  -> profile + tenant + modules + notifications (parallel)
  -> hydrate Zustand, CASL, i18n
  -> apply theme/density/lang to <html>
  -> remove HTML splash
  -> router renders /$moduleId/$menuId
       -> filter nav by ability + flags
       -> resolve page from registry (or contract view)
       -> record per-module navigation memory
~~~

Seven shell zones live in `src/core/components/shell/app-shell.tsx`. Mobile swaps zones 1–6
for its own components; the content outlet is shared.

## 3. Non-negotiables

1. **Clean URLs:** no tenant, locale, token or impersonation in the path. Headers come from
   `src/core/utils/http-client.ts`.
2. **URL state:** typed TanStack Router search (`normalizeWorkspaceSearch`). Views use
   `replace: true`; drill-down drawers (`inspectId`) push.
3. **Data-driven nav:** modules/menus/icons/badges/permissions/widget keys come from
   `src/core/api/contracts.ts` and `fixtures.ts`. Never hardcode a menu.
4. **Module isolation:** `src/modules/*` may import only `@/core/*`; never another module.
5. **State:** shared state in Zustand. Persist only preferences. Navigation memory is RAM-only.
6. **Tenancy:** every query key includes tenant, language and effective user.
7. **Access:** filter nav by CASL + feature flags; guard pages with `AccessGuard` and actions with
   `<Can>`. Impersonation is read-only.
8. **Theme:** semantic tokens and rem spacing (`bg-card`, `--primary`, `--radius`).
   No hardcoded tenant palettes or second design system.
9. **Responsive twins:** desktop `hidden lg:flex`, mobile `lg:hidden`. Keep both functional.
10. **Resilience:** keep content/widget/palette/notification error boundaries. Drafts are namespaced
    by tenant/user/route and cleared after save.
11. **Type safety:** strict TS, no `any`, no TODO stubs, respect unused checks.
12. **Verification:** `npm run typecheck` and `npm run build` must pass.

## 4. Where to look

| Task | Read first | Then open |
| :--- | :--- | :--- |
| Add module/menu/page/widget | `references/recipes.md` | `fixtures.ts`, `page-registry.tsx`, `module-widget-registry.tsx` |
| Routing/deep links | `references/contracts-and-state.md` | `router.tsx`, `nav-model.ts`, `use-shell-nav.ts` |
| Permissions/flags/impersonation | `references/contracts-and-state.md` | `permissions.ts`, `access-guard.tsx`, `fixtures.ts` |
| Navigation memory | `references/contracts-and-state.md` | `use-navigation-memory-store.ts`, rail/sidebar/dock |
| Bootstrap/API/tenant switch | `references/contracts-and-state.md` | `bootstrap-loader.tsx`, `shell-queries.ts` |
| Theme/density | `references/contracts-and-state.md` | `theme-density-engine.ts`, `src/index.css` |
| Shell layout | `SKILL.md` section 3 | `app-shell.tsx` and the specific zone |
| File locations | `references/repo-map.md` | only the named file |
| Build/debug | `references/verification.md` | `vite.config.ts`, `scripts/` |

Open only what the row names. Use targeted grep/glob; never crawl `node_modules` or `dist`.

## 5. Change workflow

1. Classify the layer: `app`, `core`, a module, or `routes`.
2. Read the routed reference and exact files.
3. State the invariants you must preserve.
4. Make the smallest coherent diff; extend a registry/contract instead of editing many zones.
5. Verify typecheck/build and the affected route at desktop + mobile.
6. Update `docs/ARCHITECTURE.md`, a module note, or an ADR when architecture/contracts change.
7. Report: summary, files, invariants, commands, unverified items.

## 6. Verify

~~~bash
npm run typecheck
npm run build
npm run skill:check
npm run dev        # http://127.0.0.1:5173
npm run preview    # built bundle on :4173
~~~

Definition of done:

- typecheck and build pass
- deep link opens directly; Back is clean
- module memory restores
- nav filtered by role/flags
- light/dark, density, desktop/mobile still work
- no console errors
- docs updated if architecture changed

## 7. Known gaps

- Mock API is the default; no live backend ships.
- Only five reference pages are implemented; others intentionally use the contract view.
- OIDC is env-driven and cannot be verified without an IdP.
- Kubb is represented by local contracts; no OpenAPI spec ships.
- React 19 Activity is not used; RAM memory + IndexedDB drafts cover retention.
- Module boundaries are conventional, not enforced by ESLint.

## 8. Stop and ask

Ask when a contract, permission, flag or route is missing; when a change would alter URL/tenancy
policy; when credentials are required; or when the request conflicts with section 3.

## 9. Deep dives

- [Full skill](SKILL.md) — rationale, full workflow, detailed guardrails
- [Repository map](references/repo-map.md)
- [Contracts and state](references/contracts-and-state.md)
- [Recipes](references/recipes.md)
- [Verification](references/verification.md)
- [Architecture](../../docs/ARCHITECTURE.md)
- [Vault hub](../../BuzMag.md)
