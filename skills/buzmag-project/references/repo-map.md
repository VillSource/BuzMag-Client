# BuzMag Repository Map

Purpose: locate the exact file immediately without crawling folders.

> [!warning] Never Crawl
> Do **not** scan `node_modules/`, `dist/`, `shots/`, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`.
> To discover generated Kubb hooks, list `src/core/api/generated/hooks/` tag folders or search inside one tag.

## 1. Root & Agent Memory

| Path | Role |
| :--- | :--- |
| `index.html` | HTML splash (`#app-splash-screen`), root mount, favicon |
| `vite.config.ts` | Vite 8 + React + Tailwind v4 plugins, `@` alias, watcher ignores |
| `tsconfig.json` | Strict TS 7, `@/*` -> `./src/*`, `noUnusedLocals`, `noUnusedParameters`, `noEmit` |
| `kubb.config.ts` | Kubb v5 OpenAPI codegen (`./openapi/v1.json` -> `./src/core/api/generated`) |
| `openapi/v1.json` | Platform OpenAPI specification (do not read whole file into context) |
| `package.json` | Scripts (`dev`, `build`, `typecheck`, `preview`, `skill:check`, `api:generate`) |
| `AGENTS.md` / `CLAUDE.md` | Tier 0 always-on agent entrypoints |
| `.agents/skills.json` | Antigravity skill discovery manifest (`entries: [{ path: "skills" }]`) |
| `BuzMag.md` | Obsidian Vault Hub (Map of Content) |
| `docs/memory/MEMORY.md` | Tier 3 living memory: module matrix, active conventions, write-back rules |
| `docs/memory/DECISIONS.md` | Architecture Decision Records (`ADR-001`+) |
| `docs/memory/LEARNINGS.md` | Engineering learnings, gotchas & verification fixes (`LRN-001`+) |
| `docs/ARCHITECTURE.md` | Detailed zone-by-zone architecture & verification log |
| `docs/OBSIDIAN.md` | Obsidian vault configuration & graph maintenance |
| `skills/buzmag-project/` | Tier 1/2 canonical architecture skill (`DIGEST.md`, `SKILL.md`, `references/`) |
| `skills/buzmag-kubb-data/` | Tier 2 Kubb + TanStack Query + Zod + Mock/HTTP data skill |
| `skills/buzmag-ui-module/` | Tier 2 React 19 + shadcn/ui + Tailwind v4 + DataGrid module skill |

## 2. `src/app`

| Path | Responsibility |
| :--- | :--- |
| `src/main.tsx` | i18n import, CSS import, React 19 root mount |
| `src/index.css` | Tailwind v4 `@theme inline`, light/dark tokens, density radius, utilities |
| `src/app/App.tsx` | `AppProviders` -> `ShellBootstrap` -> `ShellRuntime` -> `RouterProvider` |
| `src/app/bootstrap-loader.tsx` | Auth gate, 4 parallel queries, store hydration, `popReturnUrl`, splash dismissal |
| `src/app/shell-runtime.tsx` | `useThemeSync` + `useShellSSE` |
| `src/app/sign-in-screen.tsx` | OIDC / demo sign-in UI |
| `src/app/providers/` | `app-providers.tsx`, `auth-provider.tsx`, `query-provider.tsx`, `ability-provider.tsx` |

## 3. `src/core`

### API, Contracts & Kubb Output

| Path | Responsibility |
| :--- | :--- |
| `src/core/api/contracts.ts` | Canonical shell TypeScript shapes (profile, tenant, modules, menus, notifications) |
| `src/core/api/fixtures.ts` | Localized EN/TH module blueprint, tenants, roles, impersonation personas, notifications |
| `src/core/api/mock-backend.ts` | Simulated latency + mock bootstrap responses |
| `src/core/api/scoped-query.ts` | Shared `useTenantScope`, `scopedQueryOptions`, and `useScopedInvalidate` for multi-tenant query isolation |
| `src/core/api/shell-queries.ts` | `VITE_USE_MOCK_API` switch + tenant-scoped `shellQueryKeys` & `queryOptions` |
| `src/core/api/generated/{types,zod,clients,hooks}` | Kubb-generated OpenAPI artifacts grouped by tag (`legalEntities`, `costCenters`, `jobs`, `organizationUnits`, `positions`, `positionDelegations`, `organizationUnitTypes`, `jobGrades`, `jobFamilies`, `documentTypes`, `employees`, `employments`, `contracts`, `audits`, `billing`, `catalog`, `chat`, `elsa`, `files`, `health`, `humanResource`, `identity`, `notifications`, `oidc`, `oidcApplications`, `playGround`, `SSE`, `tenants`, `tickets`, `villsourceBuzMagApi`, `webhooks`) — **never edit manually** |
| `src/core/utils/http-client.ts` | Single Axios instance; injects `Authorization`, `Accept-Language`, `X-Tenant-ID`, `X-Impersonate-User`, `X-Client` |
| `src/core/utils/kubb-client.ts` | Kubb custom client adapter delegating to `httpClient` + `{param}` URL interpolation |

### Stores (`src/core/store/`)

| Store | Holds | Persistence |
| :--- | :--- | :--- |
| `use-shell-config-store.ts` | status, user, tenant, modules, language, role, impersonation, mode, density, overrides | preferences + `tenantId` |
| `use-navigation-memory-store.ts` | active module, latest mobile module, sidebar collapse, `moduleMemoryMap`, recents | `isSidebarCollapsed` only (map is RAM-only) |
| `use-notification-store.ts` | notifications, badges | RAM |
| `use-ui-store.ts` | command palette, notification drawer, mobile More sheet, shortcuts modal | RAM |
| `realtime/use-realtime-store.ts` | global SignalR `/api/v1/realtime/hub` connection state + `presenceByUserId` | RAM |

### Shell Components, UI Kit, Guards, Hooks, Registries & Utils

| Path | Responsibility |
| :--- | :--- |
| `realtime/` | `realtime-contracts.ts` (confirmed `Chat*` events), `realtime-hub.ts` (singleton SignalR hub), `presence-adapter.ts`, `use-realtime-activity.ts` (`useRealtimeActivity`, `useRealtimeEvent`, `usePresenceLookup`) |
| `identity/` | `identity.types.ts`, `identity-mock.ts`, `use-identity-directory.ts` (`useIdentityDirectoryQuery`, `useResolveUsers`, `useIdentityUserSearch`) |
| `components/shell/app-shell.tsx` | 7-zone adaptive shell composition, skip link, fetch indicator, `ContentBoundary` |
| `components/shell/desktop/{mini-rail,secondary-sidebar,top-bar}.tsx` | Desktop rail, collapsible sidebar + widget slot, breadcrumb + Cmd-K bar |
| `components/shell/mobile/{mobile-top-bar,mobile-section-tabs,mobile-floating-dock,mobile-more-sheet}.tsx` | Mobile header, scrollable tabs, 5-slot shadcn floating dock, searchable All-modules + Widget sheet |
| `components/shell/{impersonation-banner,shell-logo,module-icon,command-palette,notification-drawer,profile-menu,nav-context-menu,shortcuts-dialog,contract-view-page}.tsx` | Shared shell surfaces & contract fallback page |
| `components/guards/{access-guard,error-boundaries}.tsx` | `AccessGuard`, `FeatureFlagGuard`, `Content/Widget/Command/NotificationBoundary` |
| `components/ui/*` | shadcn/ui primitives (`card.tsx`, `combobox.tsx`, `input-group.tsx`, `select.tsx` auto-searchable via `@base-ui/react`, `floating-layer.ts` modal portal/Escape guard) + `page-kit.tsx` (`PageShell`, `WorkspaceTableShell`, `PageHeader`, `Panel`, `MetricCard`, `StatusPill`, `InfoRow`, `EmptyState`) + `data-grid.tsx` (`DataGrid` via `@tanstack/react-table` with `fillViewport` sticky headers & default `floatingActions`) — **wrap instead of editing directly** |
| `components/lookups/*` | Centralized reusable backend lookup dropdowns & query hooks (`LookupSelect`, `AsyncSearchLookupSelect`, 11 Organization lookups, `WorkflowDefinitionSelect`, `EmployeeLookupSelect`, `UserAccountSelect`, 7 API-ready HRM SmartEnum lookups) |
| `components/code-editor/*` | Shareable Monaco code editor (`CodeEditor`, `CodeEditorField` inline code block, `CodeEditorModal` dialog with `.d.ts` IntelliSense) |
| `hooks/` | `use-active-workspace.ts`, `use-shell-nav.ts`, `use-shell-shortcuts.ts`, `use-auto-draft-form.ts`, `use-entity-auto-draft.ts`, `use-shell-sse.ts`, `use-cross-tab-sync.tsx`, `use-theme-sync.ts` |
| `registries/page-registry.tsx` | `moduleId:menuId` -> lazy page (`PAGE_REGISTRY`, fallback `ContractViewPage`) |
| `registries/module-widget-registry.tsx` | `registryKey` -> lazy sidebar/sheet widget (`WIDGET_REGISTRY` + `WidgetBoundary`) |
| `utils/` | `permissions.ts`, `nav-model.ts`, `theme-density-engine.ts`, `i18n.ts`, `format.ts`, `chart-geometry.ts`, `splash.ts`, `auth-return-url.ts`, `cn.ts`, `env.ts`, `cross-tab-broadcast.ts` |

## 4. `src/routes`

| Path | Responsibility |
| :--- | :--- |
| `src/routes/router.tsx` | Code-based TanStack Router (`/`, `/$moduleId`, `/$moduleId/$menuId`) |
| `src/routes/workspace-route.tsx` | Navigation memory sync, `document.title`, `AccessGuard`, lazy page + `PageSkeleton` |
| `src/routes/route-not-found.tsx` | Router-level fallback |

## 5. `src/modules`

| Module | Files | Registry Keys |
| :--- | :--- | :--- |
| `dashboard` | `pages/dashboard-page.tsx` | `dashboard:overview` |
| `chat` | `types/chat.types.ts`, `adapters/chat-adapter.ts`, `api/{chat-service,chat-file-service,chat-mock-store}.ts`, `stores/use-chat-store.ts`, `utils/{chat-cache-helpers,chat-view-models}.ts`, `hooks/{use-chat-scope,use-chat-queries,use-chat-mutations,use-chat-realtime-bridge,use-chat-draft,use-chat-attachments}.ts`, `containers/{chat-workspace,chat-nav,chat-conversation,chat-thread,chat-info,chat-pins,chat-search,chat-dialogs,chat-attachment}-container.tsx`, `components/{chat-nav-view,chat-channel-row,chat-header-view,chat-message-list-view,chat-message-item-view,chat-composer-view,chat-attachment-chip,chat-reaction-bar,chat-read-receipts,chat-thread-panel-view,chat-info-panel-view,chat-pins-panel-view,chat-search-panel-view,chat-empty-state}.tsx`, `components/dialogs/{create-channel,discover-channels,user-picker,attachment-preview,confirm-chat}-dialog.tsx`, `pages/chat-workspace-page.tsx` | `chat:workspace` |
| `sales` | `pages/pipeline-page.tsx`, `widgets/pipeline-velocity-widget.tsx` | `sales:pipeline` / `sales-pipeline-velocity` |
| `accounting` | `pages/invoices-page.tsx`, `widgets/accounting-period-widget.tsx` | `accounting:invoices` / `accounting-period-status` |
| `inventory` | `pages/stock-page.tsx`, `widgets/warehouse-capacity-widget.tsx` | `inventory:stock` / `warehouse-capacity` |
| `hrm` | `stores/use-hrm-store.ts`, `hooks/use-hrm-page.ts`, `components/{hrm-shared-ui,employee-form-dialog,employee-action-dialogs,employee-detail-sheet,bind-user-account-dialog,employment-form-dialog,employment-action-dialogs,employment-detail-view,contract-form-dialog,contract-action-dialogs}.tsx`, `pages/{employees-page,employments-page}.tsx`, `widgets/pending-leaves-widget.tsx` | `hrm:employees`, `hrm:employments` / `hrm-pending-leaves` |
| `workflows` | `stores/use-workflows-store.ts`, `hooks/use-workflow-module-state.ts`, `api/elsa-api.ts`, `adapters/{elsa-schema,io-adapter,workflow-adapter,ui-adapter,api-adapter,index}.ts` (Elsa wire facts: `docs/memory/ELSA-SCHEMA.md`), `types/elsa.types.ts`, `utils/{flowchart-mapper,workflow-local-drafts,workflow-node-helpers,workflow-io-helpers}.ts`, `components/{create-workflow-dialog,elsa-activity-node,elsa-sequence-step-node,elsa-state-node,labeled-group-node,elsa-connection-edge,elsa-transition-edge,activity-palette,activity-property-form,embedded-activity-slot-editor,state-property-form,transition-property-form,workflow-variables-panel,workflow-input-output-panel,workflow-settings-panel,workflow-execute-dialog,workflow-confirm-dialog,instance-execution-viewer}.tsx`, `pages/{definitions,workflow-editor,running,labels}-page.tsx` | `workflows:definitions`, `workflows:definition-editor`, `workflows:running`, `workflows:labels` (`workflows:assignment` -> `ContractViewPage`) |
| `organization` | `stores/use-organization-store.ts`, `types/org-chart.types.ts`, `utils/org-chart-{graph,layout}.ts`, `hooks/{use-org-query,use-org-module-state,use-org-draft-form,use-org-chart-data}.ts`, `components/{org-crud-ui,org-form-helpers}.tsx`, `components/inspect/{org-inspect-sheet,org-inspect-primitives,ou-inspect-view,ou-inspect-sheet,position-inspect-view,position-inspect-sheet,legal-entity-inspect-view,legal-entity-inspect-sheet,index}.tsx`, `components/org-chart/{ou-chart-node,position-chart-node,org-chart-edge,org-chart-text,org-chart-breadcrumbs,position-employee-placeholder,org-chart-toolbar,org-chart-dialogs,org-chart-inspect-sheet}.tsx`, `pages/{org-chart,legal-entities,cost-centers,jobs,organization-units,positions,position-delegations,unit-types,job-grades,job-families,document-types}-page.tsx` | `organization:org-chart`, `legal-entities`, `cost-centers`, `jobs`, `organization-units`, `positions`, `position-delegations`, `unit-types`, `job-grades`, `job-families`, `document-types` |

## 6. Import & Change Impact Rules

- `src/app/*` -> may import `core` and `routes`.
- `src/core/*` -> must **never** import `src/modules/*` (compose through `core/registries/*`).
- `src/modules/*` -> may import `@/core/*` and own module files only; never another module.
- `src/routes/*` -> may import `app` and `core`.
- Any new page/widget/module must update `core/registries/*` (and `fixtures.ts` for mock menus), `docs/memory/MEMORY.md`, and this `repo-map.md`.
