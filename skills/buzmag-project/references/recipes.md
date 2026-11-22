# BuzMag Recipes

Step-by-step playbooks. Always follow the minimum-diff rule and extend registries/contracts instead of modifying shell zones.

## 1. Add a Module or Menu (Data-Driven Nav)

**Files:** `src/core/api/fixtures.ts` (and backend `/api/system/modules` contract), optionally `page-registry.tsx` and `module-widget-registry.tsx`.

1. Add module to `MODULE_BLUEPRINT` (`id`, `code`, `{ en, th }` `title`, Lucide `icon`, `defaultPath`, optional `shortcut`, `requiredPermission`, `featureFlag`, `widget.registryKey`, `sections`).
2. Add module id to `MODULE_GROUPS` (`primary` 4-5 max, `pinned`, or `more`).
3. Register `moduleId:menuId` in `PAGE_REGISTRY` if building a custom page; otherwise `ContractViewPage` renders automatically.
4. Verify visibility across `admin`, `controller`, `viewer`, and impersonation, plus deep-link load.

## 2. Add a Kubb-Backed Modular CRUD Page (Reference Pattern: `organization`)

Load [Kubb & Data Skill](../../buzmag-kubb-data/SKILL.md) and [UI & Module Skill](../../buzmag-ui-module/SKILL.md) first.

**Files:**
- `src/modules/<module>/pages/<entity>-page.tsx`
- `src/core/registries/page-registry.tsx`
- `src/core/utils/nav-model.ts` (only if adding new URL search filter keys)

1. Verify endpoint tags exist in `src/core/api/generated/hooks/<tag>/` (if `openapi/v1.json` changed, run `npm run api:generate` — never hand-edit generated files).
2. Create default-export component accepting `WorkspacePageProps` (`{ module, menu, sectionId, search }`).
3. Initialize page state via `useOrgModulePage` (or module equivalent): coordinates `scope`, `eyebrow`, `copyDeepLink`, `updateSearch`, `applyFilterPatch`, RAM pagination, and 220ms debounced `keyword` <-> `?q=`.
4. Fetch list & detail queries via `useQuery(scopedQueryOptions(scope, <kubb>QueryOptions(...)))` so query keys carry `{ tenantId, language, effectiveUserId }`.
5. Define `useMutation({ ...<kubb>MutationOptions(), onSuccess: ... })` and invalidate via URL prefix (`invalidate('/api/v1/...')`).
6. Render `<WorkspaceTableShell meta={...} actions={...} summary={...}>` (slim 1-line utility bar, optional persisted collapsible `MetricCard` summary, no bulky `PageHeader`/`Panel`) wrapping `<DataGrid fillViewport />` directly from `@/core/components/ui/data-grid` (`floatingActions = true` by default; `onRowClick` opens drawer with `updateSearch({ inspectId }, false)`).
7. Add `Sheet` for `inspectId` (close via `updateSearch({ inspectId: undefined }, true)`) and `Dialog` for Create/Edit using `useOrgAutoDraft`, `OrgDraftStatusBar`, and `validateWithZod(<kubbZodSchema>, payload, requiredKeys)`.
8. Register lazy import in `src/core/registries/page-registry.tsx`.
9. Update `docs/memory/MEMORY.md` and `references/repo-map.md`.

## 3. Add a Reference / Scaffold Page (No Backend Endpoint Yet)

**Files:** `src/modules/<module>/pages/<page>.tsx`, `src/core/registries/page-registry.tsx`.

1. For high-density tables follow `src/modules/workflows/pages/definitions-page.tsx` (`WorkspaceTableShell` + collapsible `summary` + `<DataGrid fillViewport />`); for mixed-card overviews use `PageShell`/`PageHeader`/`Panel`.
2. Read state from `search`; update tabs/filters with `replace: true`, drawers with `replace: false`.
3. Register `'moduleId:menuId': lazy(...)` in `PAGE_REGISTRY`.

## 4. Add a Lazy Module Widget

**Files:** `src/modules/<module>/widgets/<widget>.tsx`, `src/core/registries/module-widget-registry.tsx`, `fixtures.ts`.

1. Build a compact widget (120-200px tall) importing only `@/core/*` and own module files.
2. Add `'my-key': lazy(() => import('@/modules/<module>/widgets/<widget>'))` to `WIDGET_REGISTRY`.
3. Set `widget: { registryKey: 'my-key' }` on the module contract (`ModuleWidgetSlot` already provides `WidgetBoundary` + `Suspense`).
4. Verify in desktop sidebar bottom and mobile More sheet.

## 5. Add Shared URL Search State

**Files:** `src/core/utils/nav-model.ts`, owning page(s).

1. Add optional property to `WorkspaceSearch` and string literal to `SEARCH_KEYS`.
2. Verify `normalizeWorkspaceSearch` handles trimming and empty removal.
3. Update page `updateSearch` / `applyFilterPatch` calls (`replace: true` for filters, `false` for `inspectId`).
4. Document the new key in `references/contracts-and-state.md`.

## 6. Add a Permission or Feature Flag

**Files:** `src/core/api/fixtures.ts`, `src/core/utils/permissions.ts` (if logic changes), page/component `<Can>` usage.

1. Add CASL rule `{ action, subject }` to `ROLE_PERMISSIONS` and/or flag to `ROLE_FEATURE_FLAGS`.
2. Attach `requiredPermission` / `featureFlag` on module or menu item in `MODULE_BLUEPRINT`.
3. Wrap inline buttons with `<Can I="..." a="...">` (route-level `AccessGuard` runs automatically in `WorkspaceRoute`).
4. Test role switching (`admin` / `controller` / `viewer`) and impersonation in profile menu.

## 7. Add a Tenant Theme / Palette

**Files:** `src/core/api/fixtures.ts` (`TENANT_FIXTURES`), optionally `src/index.css`.

1. Add/update `TenantSummary` + `TENANT_FIXTURES[id]` (`primaryColor`, `accentColor`, `cssVars`, `mode`, `density`, `defaultLanguage`, `productName`).
2. Keep components strictly on semantic tokens (`bg-card`, `text-foreground`, `border-border`, `--primary`); never hardcode tenant hex values in JSX.
3. Verify light/dark contrast and stale variable cleanup when switching tenants.

## 8. Add an SSE Badge / Notification or Command Palette Action

- **SSE (`src/core/hooks/use-shell-sse.ts` + `use-notification-store.ts`):** Parse payload safely in real mode; add deterministic event in mock ticker; update via `setBadge` or `pushNotification`.
- **Command Palette (`src/core/components/shell/command-palette.tsx`):** Add `ShellAction` (`id`, `label`, `hint`, `icon`, `run`), close palette after execution, avoid hardcoded routes.

## 9. Debug Bootstrap or Blank Workspace

1. Check if `#app-splash-screen` cleared; wait ~400-800ms in mock mode (simulated latency).
2. Inspect console/network for the 4 bootstrap queries (`profile`, `tenant`, `modules`, `notifications`).
3. Confirm `hydrateFromBackend` succeeded and `useShellConfigStore.status === 'ready'`.
4. If Vite loops HMR, verify browser profiles/screenshots are outside the workspace (`%TEMP%`).
5. If a Kubb query shows stale tenant data, check that `scopedQueryOptions` wraps its `*QueryOptions`.
