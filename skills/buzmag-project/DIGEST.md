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
updated: 2026-11-18
---

# BuzMag Digest — Fast Path

> [!info] How to use this note
> Tier 1 operational capsule for BuzMag (~1.5k tokens). Read this and [Living Memory](../../docs/memory/MEMORY.md)
> first, then open only the routed skill/reference and target files. If anything conflicts with
> [Full Skill](SKILL.md), the full skill wins.

## 1. Project & Data-Driven Architecture

- **Stack:** Vite 8 + React 19 + TypeScript 7 (strict) + TanStack Router + TanStack Query v5 + TanStack Table v8 + Zustand v5 + Kubb v5 + shadcn/ui (Radix) + Tailwind CSS v4 + CASL + Zod v4 + i18next. **Never** use Next.js or SSR.
- **Data-driven shell:** Every module, section, menu, icon, badge, permission, feature flag, branding token, and locale flows from backend contracts (`src/core/api/contracts.ts`) or dev fixtures (`fixtures.ts`). Nothing about navigation is hardcoded.
- **Dev Mock vs Live API:**
  - Shell bootstrap (`src/core/api/shell-queries.ts`): controlled by `VITE_USE_MOCK_API` (`true` = `mock-backend.ts` + `fixtures.ts`; `false` = `httpClient` calls `/api/user/profile`, `/api/tenant/config`, `/api/system/modules`, `/api/notifications`).
  - Domain APIs: generated from `openapi/v1.json` by `kubb.config.ts` into `src/core/api/generated/{types,zod,clients,hooks}` via `src/core/utils/kubb-client.ts` -> `httpClient`.
- **Unregistered menus** automatically render `ContractViewPage` (`src/core/components/shell/contract-view-page.tsx`).

## 2. Bootstrap & Shell Zones

```text
Auth (OIDC or mock)
  -> 4 parallel queries (profile, tenant, modules, notifications)
  -> hydrate Zustand + CASL ability + i18n
  -> apply 3-tier theme / rem density / lang to <html>
  -> dismiss #app-splash-screen
  -> router resolves /$moduleId/$menuId (AccessGuard -> registered page or ContractViewPage)
```

Seven zones in `src/core/components/shell/app-shell.tsx`: Impersonation banner, Logo, Mini Rail / MD3 Floating Dock, Sectioned Sidebar / Scrollable Tabs, Top Bar (Breadcrumb + Cmd-K), Module Widget slot, Shared Content Outlet.

## 3. Module Inventory (Current Codebase)

| Module | Status | Backing |
| :--- | :--- | :--- |
| `organization` | 11 full pages (`org-chart` + 10 CRUD pages) | Kubb OpenAPI + `scopedQueryOptions` + `WorkspaceTableShell` / core `DataGrid` + `useOrgAutoDraft` |
| `dashboard`, `sales`, `accounting`, `inventory`, `hrm` | 5 reference pages + 4 widgets | Core contracts/fixtures + `PageShell` / `page-kit` |
| `workflows` | 4 Kubb/Elsa pages (`definitions`, `definition-editor`, `running`, `labels`) + 1 contract (`assignment`) | Elsa OpenAPI (`elsa` tag) + `@xyflow/react` Studio + `scopedWorkflowQueryOptions` |
| `procurement`, `analytics`, `reports`, `settings`, `admin` | Contract-driven | `ContractViewPage` |

See [Living Memory](../../docs/memory/MEMORY.md) for the full 12-module matrix.

## 4. Non-Negotiables

1. **No crawling:** Never crawl `node_modules/`, `dist/`, `shots/`, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`. Never hand-edit `generated/*`.
2. **Clean URLs:** No tenant, locale, token, or impersonation in URL path; inject via `http-client.ts` headers.
3. **URL search & history:** Validate with `normalizeWorkspaceSearch`. Views/tabs/filters use `replace: true`; `inspectId` drawers push (`replace: false`).
4. **Module isolation:** `src/modules/<name>/*` imports only `@/core/*` and its own files. Never import across modules.
5. **Tenancy & Kubb:** Never use raw Kubb `useX` hooks without wrapping `*QueryOptions` in `scopedQueryOptions(scope, ...)` (tenant + language + effective user).
6. **Access control:** Filter nav and guard routes/actions with CASL (`AccessGuard`, `<Can>`) + feature flags. Impersonation is read-only.
7. **State & drafts:** Shared state in Zustand (RAM-only nav memory; persist preferences only). Use `useAutoDraftForm` / `useOrgAutoDraft` for IndexedDB drafts.
8. **UI & responsive twins:** Semantic Tailwind tokens (`bg-card`, `--primary`), `rem` density scaling, and functional desktop (`hidden lg:flex`) + mobile (`lg:hidden`) twins.

## 5. Context Routing Table

| Task | Load Skill / Memory | Then Open |
| :--- | :--- | :--- |
| Project overview, modules, known quirks | [Living Memory](../../docs/memory/MEMORY.md) | [Decisions](../../docs/memory/DECISIONS.md), [Learnings](../../docs/memory/LEARNINGS.md) |
| Kubb endpoints, TanStack Query, Zod, Mock/HTTP | [Kubb & Data Skill](../buzmag-kubb-data/SKILL.md) | `kubb.config.ts`, `shell-queries.ts`, `use-org-query.ts` |
| React 19 UI, DataGrid, shadcn/ui, Tailwind, forms | [UI & Module Skill](../buzmag-ui-module/SKILL.md) | `page-kit.tsx`, `data-grid.tsx`, `org-form-helpers.tsx` |
| Add module, menu, page, widget, search key, guard | [Recipes](references/recipes.md) | `fixtures.ts`, `page-registry.tsx`, `nav-model.ts` |
| Routing, state stores, CASL, theme/density, SSE | [Contracts & State](references/contracts-and-state.md) | `router.tsx`, `permissions.ts`, `theme-density-engine.ts` |
| Exact file paths & impact matrix | [Repo Map](references/repo-map.md) | Only the named target file |
| Build, CDP scripts, viewport tests | [Verification](references/verification.md) | `package.json`, `scripts/` |

## 6. Memory Write-Back & Verification

- Record architectural changes in [Decisions](../../docs/memory/DECISIONS.md), non-obvious discoveries/gotchas in [Learnings](../../docs/memory/LEARNINGS.md), and module/route status changes in [Living Memory](../../docs/memory/MEMORY.md) + [Repo Map](references/repo-map.md).
- Verify before finishing: `npm run typecheck`, `npm run build`, `npm run skill:check`, and desktop (`1440x980`) + mobile (`390x844`) checks for UI changes.
