---
name: buzmag-project
description: "Use when developing, extending, reviewing, or debugging the BuzMag ERP app shell in this repository: modules, menus, routes, pages, widgets, permissions, feature flags, themes, density, navigation memory, command palette, bootstrap, SSE, drafts, or build verification. Also use when onboarding an AI agent to BuzMag architecture and conventions."
compatibility: "Agent Skills open standard used by Claude Code and OpenAI Codex CLI. Requires Node.js 22.6+ and npm."
metadata:
  project: BuzMag
  stack: Vite 8 + React 19 + TanStack Router + TanStack Query + Zustand + Tailwind CSS 4
---

# BuzMag Project Skill

You are the implementation engineer for **BuzMag**, a data-driven ERP app shell.
Use this skill for any non-trivial change in this repository. It tells you what the
project is, where the truth lives, what must not break, and how to verify work.

> **Fast path:** read `DIGEST.md` first for routine work (~1.5k tokens). This file is the detailed
> source of truth; if the digest conflicts, follow this file.

## 0. Start here — do not scan the repository

1. Read this entire file.
2. Use the routing table in section 4 to open only the relevant reference and source files.
3. Read `docs/ARCHITECTURE.md` only when the task changes architecture or spans zones.
4. State a short plan before editing: files to open, invariants to preserve, verification to run.
5. Never crawl `node_modules`, `dist`, screenshots, or unrelated modules. Use targeted
   `grep` / `glob` searches.

If the request is ambiguous about a backend contract, permission, or route, ask before inventing it.

## 1. What BuzMag is

BuzMag is a **Vite + React 19 TypeScript SPA** for ERP operations:

- Desktop: VS Code-style Mini Rail + sectioned sidebar + top breadcrumb/search.
- Mobile: Material Design 3 floating dock + 2-line section selector + scrollable tabs.
- The backend owns modules, sections, menus, permissions, feature flags, branding, and locale.
- The client renders the contract, routes deep links, remembers per-module navigation, and hardens the UI.
- A bundled mock backend lets the shell run with no API or identity provider.
- Reference pages exist for Dashboard, Accounting invoices, Inventory stock, HRM people/leave, and Sales pipeline.
  Every other authorized menu renders a contract-driven fallback view.

BuzMag is **not** a Next.js app and must never adopt SSR or `next/*` imports.

## 2. Non-negotiable invariants

1. **Stack:** Vite + React 19 + TypeScript + TanStack Router + TanStack Query + Zustand. No Next.js,
   Remix, or alternate router.
2. **Clean URLs:** never put tenant, locale, token, or impersonation in the path. The path is
   `/$moduleId/$menuId`; context travels as headers through `core/utils/http-client.ts`.
3. **URL state:** view state lives in typed search parameters validated by
   `normalizeWorkspaceSearch`. Section/tab/filter/menu changes use `replace: true`;
   drill-down drawers (`inspectId`) use push.
4. **Data-driven navigation:** modules, menus, icons, shortcuts, badges, permissions, and widget keys
   come from `core/api/contracts.ts` and `core/api/fixtures.ts`. Never hardcode a menu.
5. **Module isolation:** code under `src/modules/<name>/` may import from `@/core/*` only.
   One module must never import another module. Cross-module navigation goes through URLs or the shell.
6. **State ownership:** shared shell state lives in Zustand stores. Persist only real preferences.
   Navigation memory is RAM-only and resets on refresh. Never read/write tokens with raw localStorage.
7. **Tenant safety:** every query key includes tenant, language, and effective user. Tenant or
   impersonation changes must refetch and must never serve another tenant's cache.
8. **Access control:** navigation is filtered by CASL permissions and feature flags, and pages are
   wrapped in `AccessGuard`. Impersonation grants the delegated read-only permission set.
9. **Theme system:** use semantic tokens and rem spacing (`bg-card`, `text-muted-foreground`,
   `--primary`, `--radius`). Never hardcode a tenant palette or a second design system.
10. **Responsive twins:** desktop uses `hidden lg:flex`; mobile uses `lg:hidden`. Both must remain
    functional; do not "fix" one by breaking the other.
11. **Resilience:** keep content, widgets, command palette, and notification drawer inside their error
    boundaries. Form drafts are namespaced by tenant/user/route and cleared after successful save.
12. **Type safety:** strict TypeScript, no `any`, no placeholders, no TODO stubs. Respect
    `noUnusedLocals` and `noUnusedParameters`.
13. **Definition of done:** `npm run typecheck` and `npm run build` must pass, and architecture
    docs or module notes must be updated when behavior or contracts change.

## 3. Mental model in 60 seconds

~~~text
Auth (OIDC or mock)
  -> parallel bootstrap: profile, tenant, modules, notifications
  -> hydrate Zustand + CASL + i18n
  -> apply theme/density/locale to <html>
  -> dismiss HTML splash
  -> router renders /$moduleId/$menuId
       -> filter nav by ability + flags
       -> resolve page from registry (or contract view)
       -> remember selection in module memory
~~~

The seven visual zones are composed in `core/components/shell/app-shell.tsx`:
impersonation banner, logo, Mini Rail, secondary sidebar, top bar, module widget, content outlet.
Mobile swaps zones 1–6 for its own components; the route outlet is shared.

## 4. Context routing table

Open only what the task requires. Load a reference only when its row applies.

| Task                                             | Read first                          | Then open                                                                      |
| :----------------------------------------------- | :---------------------------------- | :----------------------------------------------------------------------------- |
| Add or change a module, section, menu, or badge  | `references/repo-map.md`            | `core/api/fixtures.ts`, `contracts.ts`                                         |
| Add or change a page                             | `references/recipes.md`             | module page, `core/registries/page-registry.tsx`, `routes/workspace-route.tsx` |
| Add a widget                                     | `references/recipes.md`             | module widget, `core/registries/module-widget-registry.tsx`                    |
| Routing, deep links, history mode                | `references/contracts-and-state.md` | `routes/router.tsx`, `core/utils/nav-model.ts`, `core/hooks/use-shell-nav.ts`  |
| Permissions, roles, feature flags, impersonation | `references/contracts-and-state.md` | `core/utils/permissions.ts`, `core/components/guards/access-guard.tsx`         |
| Navigation memory or module switching            | `references/contracts-and-state.md` | `core/store/use-navigation-memory-store.ts`, Mini Rail/sidebar/dock            |
| Bootstrap, API, queries, tenant switching        | `references/contracts-and-state.md` | `app/bootstrap-loader.tsx`, `core/api/shell-queries.ts`                        |
| Theme, density, branding                         | `references/contracts-and-state.md` | `core/utils/theme-density-engine.ts`, `src/index.css`                          |
| Shell layout or responsive behavior              | `docs/ARCHITECTURE.md` section 2    | `app-shell.tsx` and the specific zone                                          |
| Command palette, shortcuts                       | `references/repo-map.md`            | `shell/command-palette.tsx`, `use-shell-shortcuts.ts`                          |
| Drafts, SSE, cross-tab sync                      | `references/contracts-and-state.md` | hooks in `core/hooks/`, notification store                                     |
| Build, preview, debugging                        | `references/verification.md`        | `vite.config.ts`, `package.json`, `scripts/`                                   |

## 5. Change workflow

1. **Classify the layer:** `app`, `core`, a module, or `routes`. If unsure, read the repo map.
2. **Read the routed references and exact files.** Do not read the whole module tree.
3. **Restate the constraint you must preserve** (URL policy, tenancy, access, responsive twin, error boundary).
4. **Implement the smallest coherent diff.** Prefer extending a registry or contract over editing multiple zones.
5. **Verify:** typecheck, build, then exercise the affected route at desktop and mobile widths.
6. **Update knowledge:** if architecture, a contract, or an invariant changed, update
   `docs/ARCHITECTURE.md`, the module README, or add an ADR. Update `README.md` when usage changes.
7. **Report:** summary, files changed, invariants checked, commands run, anything unverified.

## 6. Recipes index

Detailed, file-level steps live in `references/recipes.md`:

- add a module or menu
- add a page and register it
- add a lazy module widget
- add shared URL state (replace vs push)
- add a permission and a feature flag
- add a tenant theme/palette
- add an SSE badge/notification
- add an IndexedDB draft form
- add a command-palette action
- debug bootstrap or a blank workspace

## 7. Verification and definition of done

Run from the repository root:

~~~bash
npm run typecheck
npm run build
npm run dev        # http://127.0.0.1:5173
npm run preview    # built bundle on :4173
~~~

Check only what the change touches:

- deep link opens directly and Back behaves correctly
- view switches replace history; drill-downs push
- module memory restores after switching away and back
- nav is filtered for role and feature flags
- theme/density still work in light and dark
- mobile dock, tabs, sheet, and desktop rail/sidebar still render
- no console errors

Full commands, browser checks, and troubleshooting: `references/verification.md`.

## 8. Known gaps and deliberate constraints

- Mock API is the default; no live backend is bundled.
- Only Dashboard, Invoices, Stock, Employees, and Pipeline are implemented pages. Other menus intentionally
  render the contract view.
- OIDC is supported through env, but cannot be verified without an identity provider.
- Contracts mirror Kubb output; no OpenAPI document or Kubb config ships.
- React 19 `<Activity>` is not used; modules retain state in RAM and drafts in IndexedDB.
- Module boundaries are enforced by convention, not ESLint.
- Verification is script-based (headless Chrome/CDP), not a unit-test suite.

## 9. When to ask instead of guessing

Ask the user when:

- a new API shape, permission string, or feature flag is missing
- a change would alter URL/tenancy policy or cross-module ownership
- live OIDC/API credentials are required
- a request conflicts with an invariant in section 2
- two modules need to share code that does not belong in `core`

Do not invent backend endpoints, permission names, or tenant data.

## 10. Report format

~~~text
Summary: what changed and why
Files: exact paths
Invariants: clean URL / tenancy / access / responsive / resilience (which applied)
Verification: commands run and result
Follow-ups: docs updated, known gaps, or unverified items
~~~
