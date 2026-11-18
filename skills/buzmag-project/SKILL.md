---
name: buzmag-project
description: "Use when developing, extending, reviewing, or debugging the BuzMag ERP app shell in this repository: architecture, modules, menus, routes, registries, permissions, feature flags, themes, density, navigation memory, command palette, bootstrap, SSE, drafts, memory updates, or build verification."
compatibility: "Agent Skills open standard. Requires Node.js 22.6+ and npm."
metadata:
  project: BuzMag
  stack: Vite 8 + React 19 + TypeScript 7 + TanStack Router + TanStack Query + Zustand + Kubb + Tailwind CSS v4 + shadcn/ui
---

# BuzMag Project Skill

You are the **Principal Frontend Architect** for **BuzMag**, a data-driven modular ERP SPA.
Use this skill for shell architecture, cross-zone work, routing, permissions, and onboarding.

> **Fast path:** Always read [Digest](DIGEST.md) and [Living Memory](../../docs/memory/MEMORY.md) first (~2k tokens combined).
> For domain API/Kubb work, pair with [Kubb & Data Skill](../buzmag-kubb-data/SKILL.md).
> For React/shadcn/Tailwind module pages, pair with [UI & Module Skill](../buzmag-ui-module/SKILL.md).

## 0. Anti-Crawl & Discovery Rules

1. **Do not scan the repository blindly.** Use the Context Routing Table in [Digest](DIGEST.md) or section 4 below.
2. **Forbidden crawl targets:** `node_modules/`, `dist/`, `shots/`, `.git/`, `.npm-cache/`, `.chrome-*/`, lockfiles, `openapi/v1.json`, and bulk-scanning `src/core/api/generated/`.
3. **Targeted reads only:** When using Kubb outputs, list tag directories under `src/core/api/generated/hooks/` or search a specific tag folder; never dump the whole generated tree.
4. **Never hand-edit `src/core/api/generated/*`.** Regenerate from `openapi/v1.json` via `npm run api:generate`.
5. **Architecture deep dives:** Read [Architecture Notes](../../docs/ARCHITECTURE.md) only when changing shell zones or cross-cutting flows.

## 1. What BuzMag Is (Data-Driven ERP SPA)

BuzMag renders its entire navigation, authorization, branding, and workspace chrome from server contracts (or bundled dev mock data):

- **Desktop (>=1024px):** VS Code-style Mini Rail + sectioned secondary sidebar + breadcrumb/Cmd-K top bar.
- **Mobile (<1024px):** Material Design 3 floating dock + 2-line section selector + scrollable section tabs + More sheet.
- **Dual-Mode Data Flow:**
  - **Shell bootstrap (`VITE_USE_MOCK_API`):** `src/core/api/shell-queries.ts` returns `mock-backend.ts` + localized `fixtures.ts` (EN/TH, 3 tenants, 3 demo roles, impersonation personas) when `true` (default in dev), or calls real `/api/*` endpoints via `httpClient` when `false`.
  - **Domain modules:** `organization` uses Kubb-generated TanStack Query v5 options + Zod v4 schemas from `openapi/v1.json`; `dashboard`/`sales`/`accounting`/`inventory`/`hrm` ship reference UIs; `workflows` ships 3 scaffolds; all other authorized menus render `ContractViewPage` automatically.

## 2. Non-Negotiable Invariants

1. **Stack:** Vite 8 + React 19 + TypeScript 7 + TanStack Router + TanStack Query + TanStack Table + Zustand + Kubb + shadcn/ui + Tailwind CSS v4. No Next.js, Remix, or SSR.
2. **Clean URLs:** Route path is `/$moduleId/$menuId`. Never place tenant, locale, token, or impersonation in the path; `src/core/utils/http-client.ts` injects `Authorization`, `Accept-Language`, `X-Tenant-ID`, `X-Impersonate-User`, and `X-Client`.
3. **URL state & history:** All view/filter/drawer params live in `WorkspaceSearch` validated by `normalizeWorkspaceSearch`. Section, menu, tab, filter, and search changes use `replace: true`; `inspectId` drawers push (`replace: false`) so browser Back closes the drawer cleanly.
4. **Data-driven navigation:** Modules, sections, menus, icons, shortcuts, badges, permissions, flags, and widget keys come from contracts/fixtures. Never hardcode a menu in shell components.
5. **Module isolation:** Files in `src/modules/<name>/*` may import only `@/core/*` and own module files. Cross-module navigation uses URLs/deep links (`navigate` or `useShellNav`), never direct cross-module imports.
6. **State ownership:** Zustand holds shared shell/module state (`useShellConfigStore`, `useNavigationMemoryStore`, `useNotificationStore`, `useUiStore`, `useOrganizationStore`). Persist user preferences and sidebar collapse only; navigation memory is RAM-only. Never store tokens in raw `localStorage`.
7. **Tenant isolation:** Every TanStack Query key includes tenant, language, and effective user. Shell queries enforce this in `shellQueryKeys`; Kubb queries **must** be wrapped with `scopedQueryOptions(scope, ...)` (never call raw Kubb `useX` hooks directly in multi-tenant pages).
8. **Access control:** Navigation pre-filters via `filterVisibleModules` / `filterVisibleItems` (CASL + feature flags). Routes enforce `AccessGuard`; inline actions use `<Can>`. Impersonation switches ability to read-only viewer permissions and renders `ImpersonationBanner`.
9. **Theme & density:** Three-tier precedence (personal override > tenant palette > `src/index.css`). Use semantic tokens (`bg-card`, `text-muted-foreground`, `--primary`, `--radius`) and `rem` spacing so density (`comfortable` 16px, `normal` 14px, `compact` 12px) scales proportionally.
10. **Responsive twins:** Keep desktop (`hidden lg:flex`) and mobile (`lg:hidden`) shell twins functional and parity-checked.
11. **Resilience:** Preserve `ContentBoundary`, `WidgetBoundary`, `CommandBoundary`, `NotificationBoundary`, and tenant/user/route-scoped IndexedDB drafts (`useAutoDraftForm` / `useOrgAutoDraft`).
12. **Type safety:** Strict TypeScript (`noUnusedLocals`, `noUnusedParameters`, no `any`, no TODO stubs).

## 3. Mental Model & Composition Seams

- **Shell Bootstrap:** `main.tsx` -> `AppProviders` -> `ShellBootstrap` (auth gate + 4 parallel queries) -> `ShellRuntime` (theme sync + SSE) -> `RouterProvider`.
- **Composition Seams:** `src/core/` must never import `src/modules/` directly. Instead, `src/core/registries/page-registry.tsx` (`moduleId:menuId` lazy map -> `ContractViewPage` fallback) and `src/core/registries/module-widget-registry.tsx` (`registryKey` lazy map) compose modules safely.

## 4. Detailed Routing Table

| Task | Read First | Target Files |
| :--- | :--- | :--- |
| Project status, module matrix | [Living Memory](../../docs/memory/MEMORY.md) | [Decisions](../../docs/memory/DECISIONS.md), [Learnings](../../docs/memory/LEARNINGS.md) |
| Kubb endpoints, OpenAPI, Query/Zod | [Kubb & Data Skill](../buzmag-kubb-data/SKILL.md) | `kubb.config.ts`, `kubb-client.ts`, `shell-queries.ts`, `use-org-query.ts` |
| React 19 UI, DataGrid, forms, tokens | [UI & Module Skill](../buzmag-ui-module/SKILL.md) | `page-kit.tsx`, `data-grid.tsx`, `org-form-helpers.tsx`, `src/index.css` |
| Add/modify module, menu, page, widget | [Recipes](references/recipes.md) | `fixtures.ts`, `page-registry.tsx`, `module-widget-registry.tsx` |
| Routing, stores, CASL, theme, SSE, drafts | [Contracts & State](references/contracts-and-state.md) | `router.tsx`, `nav-model.ts`, `permissions.ts`, `theme-density-engine.ts` |
| File locations & change impact | [Repo Map](references/repo-map.md) | Named file only |
| Typecheck, build, CDP scripts, debug | [Verification](references/verification.md) | `package.json`, `vite.config.ts`, `scripts/` |

## 5. Change Workflow & Self-Updating Memory

1. **Check memory:** Read [Digest](DIGEST.md) + [Living Memory](../../docs/memory/MEMORY.md).
2. **Route & plan:** Classify layer (`app`, `core`, `modules/<name>`, `routes`), load the routed skill/reference, and state invariants to preserve.
3. **Implement minimally:** Extend registries, contracts, or existing module helpers rather than duplicating logic or breaking shell isolation.
4. **Verify:** Run `npm run typecheck` and `npm run build`. Exercise desktop (`1440x980`) and mobile (`390x844`) for UI changes.
5. **Write back memory:**
   - Added/updated module, route, store, or file? Update [Living Memory](../../docs/memory/MEMORY.md) and [Repo Map](references/repo-map.md).
   - Made an architectural choice? Append an `ADR-XXX` in [Decisions](../../docs/memory/DECISIONS.md).
   - Solved a subtle bug/gotcha or uncovered a reusable pattern? Append an `LRN-XXX` in [Learnings](../../docs/memory/LEARNINGS.md).
   - Run `npm run skill:check` after any doc/skill/memory edit.

## 6. Report Format

```text
Summary: what changed and why
Files: exact paths
Invariants: clean URL / tenancy / Kubb scoping / access / module isolation / responsive / resilience
Verification: commands run (typecheck, build, skill:check, browser) and exact results
Memory updated: docs/memory/* or references/* updated (or why none needed)
```
