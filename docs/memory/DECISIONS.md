---
title: BuzMag Architecture Decisions
aliases:
  - ADRs
  - BuzMag Decisions
tags:
  - buzmag
  - memory
  - adr
  - architecture
status: active
updated: 2026-11-18
---

# Architecture Decision Records (ADRs)

Immutable log of structural choices in BuzMag. Consult this before proposing alternative libraries, URL schemes, or state boundaries. Back to [Living Memory](MEMORY.md).

---

### ADR-001: Pure Client SPA (Vite 8 + React 19 + TanStack Router)
- **Context:** BuzMag is a highly stateful multi-tenant ERP shell with client-side memory, keyboard shortcuts, and OIDC auth.
- **Decision:** Use Vite + React 19 + code-based TanStack Router (`src/routes/router.tsx`); explicitly forbid Next.js, Remix, or SSR adapters.
- **Consequences:** All state/routing conventions stay lightweight and predictable; Vite requires Node 22.6+ (`--configLoader native`).

### ADR-002: Clean URLs + Header-Injected Context
- **Context:** Multi-tenancy, localization, and support impersonation must be tamper-resistant and deep-link portable across tenants.
- **Decision:** Keep route paths strictly `/$moduleId/$menuId` (plus `/` and `/$moduleId` redirects). Never put `tenantId`, `lang`, `token`, or `impersonateUser` in the path. Inject `Authorization`, `Accept-Language`, `X-Tenant-ID`, `X-Impersonate-User`, and `X-Client` inside `src/core/utils/http-client.ts`.
- **Consequences:** Every Axios and Kubb call inherits the active workspace context transparently without polluting URLs.

### ADR-003: Dual-Mode Data-Driven Shell (Server Contracts + Dev Mock)
- **Context:** Frontend development and review must run smoothly without a live backend or IdP while guaranteeing 1:1 parity with server contracts.
- **Decision:** `src/core/api/shell-queries.ts` switches cleanly on `VITE_USE_MOCK_API` between `mock-backend.ts` + localized `fixtures.ts` and `httpClient.get`. Every menu, icon, badge, permission, flag, and branding palette renders from data; unregistered menus render `ContractViewPage`.
- **Consequences:** No hardcoded navigation menus are permitted in desktop or mobile shell components.

### ADR-004: URL Search Validation & Replace/Push History Split
- **Context:** ERP tables have dense filters (`tab`, `q`, `country`, `status`, etc.) and detail drawers (`inspectId`). Pushing every filter keystroke ruins browser Back.
- **Decision:** Store view state in typed `WorkspaceSearch` validated by `normalizeWorkspaceSearch` (`src/core/utils/nav-model.ts`). View, tab, section, search, and filter updates use `replace: true`; detail inspection (`inspectId`) pushes (`replace: false`).
- **Consequences:** Pressing browser Back closes an open drawer cleanly without stepping through prior filter clicks.

### ADR-005: Kubb OpenAPI Codegen + Mandatory `scopedQueryOptions`
- **Context:** `kubb.config.ts` generates types, Zod v4 schemas, Axios clients (via `src/core/utils/kubb-client.ts`), and TanStack Query v5 options from `openapi/v1.json`. However, Kubb-generated query keys (`[{ url }, params]`) omit tenant, language, and effective user.
- **Decision:** Never hand-edit `src/core/api/generated/*` (regenerate via `npm run api:generate`). Wrap all Kubb `*QueryOptions` with `scopedQueryOptions(scope, options)` (`src/modules/organization/hooks/use-org-query.ts`) and invalidate by URL prefix (`useOrgInvalidate`).
- **Consequences:** Switching tenant or impersonated user never serves another tenant's cached data; bulk-scanning `generated/` or `openapi/v1.json` is banned to protect agent context budgets.

### ADR-006: Strict State Partitioning (Zustand / Query / IndexedDB)
- **Context:** Mixing URL state, server cache, volatile navigation history, and form drafts leads to stale leaks across tenants.
- **Decision:**
  - Server data -> TanStack Query (tenant/user-scoped keys)
  - URL view/filter/drawer state -> TanStack Router `WorkspaceSearch`
  - Shared UI & per-module pagination -> RAM Zustand stores (`useShellConfigStore`, `useNavigationMemoryStore`, `useNotificationStore`, `useUiStore`, `useOrganizationStore`), persisting only real user preferences + `isSidebarCollapsed`
  - Unsaved forms -> IndexedDB via `useAutoDraftForm` / `useOrgAutoDraft`, keyed by `draft:<tenantId>:<userId>:<pathname>:<draftKey>`
- **Consequences:** Hard refresh cleanly resets volatile RAM module memory while restoring unsaved drafts and user theme/density preferences.

### ADR-007: Strict Module Isolation via Core Composition Seams
- **Context:** An ERP with 12+ modules becomes unmaintainable if modules import each other's internals.
- **Decision:** `src/modules/<name>/*` may import only `@/core/*` and its own files. `src/core/*` never imports `src/modules/*`; composition occurs strictly through lazy `PAGE_REGISTRY` and `WIDGET_REGISTRY` in `src/core/registries/`.
- **Consequences:** Cross-module workflows link via TanStack Router URLs + `WorkspaceSearch` (e.g., `?legalEntityRefId=...&action=create`).

### ADR-008: Three-Tier Theme Precedence & Proportional `rem` Density
- **Context:** Tenants require brand customization (`primaryColor`, `cssVars`) and density modes without duplicating component CSS.
- **Decision:** `applyThemeAndDensityToDOM` applies `personalTheme > tenant.theme > src/index.css` defaults onto `<html>`, calculates readable `--primary-foreground` luminance, cleans stale vars, and sets root `fontSize` + `--radius` (`comfortable` 16px/0.75rem, `normal` 14px/0.5rem, `compact` 12px/0.25rem).
- **Consequences:** Components must strictly use semantic Tailwind v4 tokens (`bg-card`, `text-muted-foreground`, `--primary`) and `rem` utilities.

### ADR-009: Responsive Twins & Fault Isolation Boundaries
- **Context:** Desktop workspace (Mini Rail + collapsible sidebar) and mobile workspace (MD3 floating dock + scrollable tabs + More sheet) have distinct ergonomics.
- **Decision:** Render desktop (`hidden lg:flex`) and mobile (`lg:hidden`) shell twins around a shared `<Outlet />`, protected by `ContentBoundary`, `WidgetBoundary`, `CommandBoundary`, and `NotificationBoundary`.
- **Consequences:** Changing any shell chrome requires checking both `1440x980` desktop and `390x844` mobile viewports.

### ADR-010: 4-Tier Progressive Disclosure Memory & Obsidian Vault
- **Context:** Monolithic `CLAUDE.md`/`AGENTS.md` files cause context rot and repeated repo crawling across coding agents, while opaque memory databases cannot be audited by humans.
- **Decision:** Structure repository knowledge as 4 progressive tiers stored in Git-tracked Markdown formatted for Obsidian (`AGENTS.md` -> `DIGEST.md` + `docs/memory/MEMORY.md` -> specialized domain skills -> `DECISIONS.md` & `LEARNINGS.md`), validated by `npm run skill:check`.
- **Consequences:** Agents onboard accurately in ~2k tokens without crawling `node_modules/`, `dist/`, or `generated/`, and humans can browse/edit the exact same brain in Obsidian.

### ADR-011: Elsa v3 React Flow Studio & Data-Driven Activity Mapping
- **Context:** The `workflows` module integrates 106 endpoints under the `Elsa` OpenAPI tag (`/api/v1/elsa/*`), requiring a visual flowchart builder (`/workflows/defindation/$workflowId/edit`) and live per-node instance execution inspection.
- **Decision:** Build the canvas with `@xyflow/react` using custom semantic-token node (`ElsaActivityNode`) and edge (`ElsaConnectionEdge`) components. All activity types, ports, inputs, expression syntaxes, variable types, storage drivers, and strategies are loaded dynamically from `/api/v1/elsa/descriptors/*`, serialized bidirectionally to Elsa v3 `Elsa.Flowchart` JSON (`flowchart-mapper.ts`), and scoped per tenant/user via `scopedWorkflowQueryOptions`. Sub-routes in `src/routes/router.tsx` compose via `WorkspaceRoute` and `PAGE_REGISTRY` without breaching module isolation.
- **Consequences:** Zero hardcoded activity schemas; workflows created either in the React Flow Studio or code-first on the backend render, auto-layout, execute, and overlay live node execution telemetry cleanly.

### ADR-012: Multi-Paradigm Elsa 3.9 Studio (Flowchart, Sequence & State Machine)
- **Context:** Elsa 3.9 supports three root execution containers (`Elsa.Flowchart`, `Elsa.Sequence`, and `Elsa.StateMachine`), each with distinct authoring ergonomics and JSON payload shapes.
- **Decision:** Require workflow type selection (default `Flowchart`) and a mandatory workflow name upfront via `CreateWorkflowDialog` before opening Studio, then switch the Studio canvas, palette controls, inspector forms, and bidirectional JSON mapper (`flowchart-mapper.ts`) dynamically by `workflowKind`:
  - `flowchart`: 2D graph with port handles, nested `LabeledGroupNode` subflows, and `connections[]`.
  - `sequence`: Top-to-bottom linear pipeline (`ElsaSequenceStepNode`) with derived sequential connectors, `+` index insertion, `↑`/`↓` reordering, and ordered `activities[]` without `connections`.
  - `statemachine`: Directed state-transition graph (`ElsaStateNode` + `ElsaTransitionEdge`), `StatePropertyForm` (`Entry`/`Exit` activities, initial/final flags, outbound priority), and `TransitionPropertyForm` (`Trigger` vs automatic triggerless mode, guard `Condition`, transition `Action`).
- **Consequences:** All three Elsa 3.9 workflow paradigms share tenant-scoped IndexedDB drafts, live execution telemetry in `InstanceExecutionViewer`, and strict TypeScript serialization without duplicating Studio shell chrome.

### ADR-013: Elsa 3.9 Adapter Boundary (React Flow <-> Studio Draft <-> Elsa JSON/API)
- **Context:** Elsa JSON conversion (definition, UI, input, output, REST bodies) was spread across a 3.9k-line mapper plus API helpers.
- **Decision:** Put the stable entry points in `src/modules/workflows/adapters/` (`elsa-schema`, `io-adapter`, `workflow-adapter`, `ui-adapter`, `api-adapter`; barrel `index.ts`). `utils/workflow-io-helpers.ts` re-exports `io-adapter`; `flowchart-mapper.ts` consumes `elsa-schema`/`io-adapter` and keeps tree/React Flow logic. Import/Paste/Export JSON and Execute/Dispatch/Resume bodies go through adapters. Wire facts live in [ELSA-SCHEMA](ELSA-SCHEMA.md).
- **Consequences:** One place for Elsa wire quirks (type aliases, VersionOptions, Input expression objects, persistable inputs); existing imports unchanged.

### ADR-014: Shareable Core Code Editor (`src/core/components/code-editor/`) & Elsa JS IntelliSense
- **Context:** Workflow Studio needed Monaco-based JavaScript scripting with Elsa `.d.ts` autocomplete, and future modules need a reusable code editor without violating module isolation (`src/modules/*` cannot import across modules).
- **Decision:** Place `CodeEditor`, `CodeEditorField` (inline code block preview + trigger), and `CodeEditorModal` (Radix `Dialog` + Monaco with `fixedOverflowWidgets: true` and theme sync) in `src/core/components/code-editor/`. Wire `useElsaJsTypeDefinitions` in `src/modules/workflows/hooks/use-elsa-js-types.ts` to `POST /api/v1/elsa/scripting/javascript/type-definitions/{workflowDefinitionId}` and render `CodeEditorField` for `JavaScript` expressions in `ActivityPropertyForm` and `TransitionPropertyForm`.
- **Consequences:** Any module can reuse `@/core/components/code-editor` while keeping module boundaries strict and bundling `monaco-editor` locally via `loader.config({ monaco })`.

### ADR-015: Organization Chart React Flow Tree, Dotted-Line Twin Nodes & Employee Placeholder
- **Context:** The `organization` module required an interactive Organization Chart (`/organization/org-chart`, first feature menu in `common`) visualizing Organization Units, nested Position reporting trees, dotted-line reporting relationships, upcoming Employee assignments, and full hierarchy/reporting-line management.
- **Decision:**
  - Build a deterministic two-pass logical forest (`org-chart-graph.ts`) + density-aware tidy-tree layout (`org-chart-layout.ts`) rendered with `@xyflow/react` (`OuChartNode`, `PositionChartNode`, `OrgChartEdge`) inside `org-chart-page.tsx`.
  - Hydrate `dottedLine` relationships (absent from `PositionSummaryResponse`) via tenant-scoped parallel `useQueries` over `getPositionQueryOptions`. When a position has `dottedLine`, render two distinct nodes: a **`Primary`** node (`pos:<refId>:primary`, owning direct reports) and a leaf **`Secondary / Dotted Line`** twin (`pos:<refId>:dotted`) connected via dashed edge under the dotted-line manager with synchronized highlight and jump-to-twin panning.
  - Perform quick reporting-line moves (dialog and canvas drag-to-connect) via `ensureQueryData(getPositionQueryOptions)` + `updatePositionBodySchema` + `updatePositionMutationOptions` so full `UpdatePositionRequest` fields are preserved without a dedicated backend move endpoint.
  - Isolate employee occupancy/seat rendering in `PositionEmployeePlaceholder` (consuming live `getPositionVacancyStatusQueryOptions` metrics plus `assignedEmployees[]` placeholder) until the HR Employee Assignment API is published.
- **Consequences:** Dotted-line graphs remain strictly acyclic, existing position metadata is never clobbered on reporting-line moves, and future employee assignment integration drops cleanly into `PositionEmployeePlaceholder`.

### ADR-016: Organization Chart Spatial OU Containers (React Flow Subflows), Cross-OU Overlays & Long-Text Resilience
- **Context:** Rendering Position nodes as external siblings next to Child OUs obscured OU-to-Position containment, while long Thai/English names and wide flat teams stretched or broke card layouts.
- **Decision:**
  - Upgrade `org-chart-graph.ts` and `org-chart-layout.ts` to a deterministic **two-level spatial container layout** using React Flow v12 `parentId` subflows: each `ouBlock` renders as a container frame (`zIndex: 0`, explicit `style: { width, height }`) emitted strictly before its contained `positionNode` children (`zIndex: 20`, relative coordinates, internal edges at `zIndex: 10`). Child OUs connect externally (`zIndex: 5`).
  - Pack 4+ flat sibling leaf positions inside an OU into a 2–3 column grid, keep cross-OU primary managers as clickable `Reports to` pills with hover/select animated overlay edges (`position-cross-ou`, `zIndex: 30`), and compute panning centers via `getInternalNode(id)?.internals.positionAbsolute`.
  - Add drill-down focus breadcrumbs (`OrgChartBreadcrumbs`), chain highlighting/dimming, smart initial expansion (`<= 25` positions expanded; larger trees collapsed by depth), keyboard shortcuts (`/`, `F`, `Esc`), and `OrgChartText` (`line-clamp-2` / `truncate` + `break-words [overflow-wrap:anywhere]` + Radix `<Tooltip>`) paired with 2-line layout height budgets.
- **Consequences:** Position containment is visually unambiguous, panning/FitView/MiniMap remain exact without 2-pass relayout jitter, and long unbroken codes or multilingual titles never break cards or the inspect sheet.

### ADR-017: Searchable Global `Select` via shadcn v4 `@base-ui/react` `Combobox` & `InputGroup`
- **Context:** The global `Select` (`src/core/components/ui/select.tsx`) wrapped native `<select>`, preventing users from searching long dropdown lists (Legal Entities, Organization Units, Positions, Cost Centers, Workflow definitions/variables/options) across `DataGrid`, `organization`, and `workflows`.
- **Decision:** Add shadcn v4 `@shadcn/input-group` (`src/core/components/ui/input-group.tsx`) and `@shadcn/combobox` (`src/core/components/ui/combobox.tsx`, backed by `@base-ui/react`), and upgrade `Select` in-place while preserving `<option>`/`<optgroup>` JSX children and `value`/`onChange` compatibility:
  - Lists with `> 5` options (or `searchable={true}`) automatically render a searchable `Combobox` popup with auto-focused search input and `autoHighlight` keyboard selection.
  - Compact lists (`<= 5` options, unless `searchable={true}`) render a matching `@base-ui/react/select` popover without a search bar.
  - Coordinate nested Base UI popups inside Radix `Dialog`/`Sheet` via `src/core/components/ui/floating-layer.ts` (`useModalPortalContainer` + `hasOpenFloatingPopup`).
- **Consequences:** All existing `<Select>` call sites become searchable for larger lists with zero caller rewrites, while new code can also compose `@/core/components/ui/combobox` directly or pass `options` / `searchable` / `onValueChange` to `Select`.

### ADR-018: Smart/Dumb Shared Record Inspect Sidebars (`src/modules/organization/components/inspect/`)
- **Context:** Right-hand `Sheet` detail drawers for Organization Units, Positions, and Legal Entities were duplicated across `org-chart-inspect-sheet.tsx` and inline page components (`organization-units-page.tsx`, `positions-page.tsx`, `legal-entities-page.tsx`), causing divergent UX and repeated TanStack Query / layout code.
- **Decision:** Extract a Smart/Dumb inspection layer under `src/modules/organization/components/inspect/`:
  - **Dumb shell & primitives:** `OrgInspectSheet` (Radix `Sheet`, `ScrollArea`, `OrgChartText` title clamping, loading skeletons, error/retry, footer) and `org-inspect-primitives.tsx` (`InspectActionBar`, `InspectInfoCard`, `InspectSection`, `InspectEntityLink`, `InspectEmptyBox`).
  - **Dumb views:** `OuInspectView`, `PositionInspectView`, and `LegalEntityInspectView` (pure presentational, CASL `<Can>`-gated optional actions, zero queries/router hooks).
  - **Smart containers:** `OuInspectSheet`, `PositionInspectSheet`, and `LegalEntityInspectSheet` (own `scopedQueryOptions` queries and entity-scoped sub-mutations).
  - `OrgChartInspectSheet` becomes a thin dual-mode dispatcher mounting `OuInspectSheet` and `PositionInspectSheet` with mutually exclusive `inspectRefId` to preserve close animations while keeping inactive queries disabled.
- **Consequences:** Every Organization record type has one canonical inspect UI shared by both the Org Chart and directory pages, reducing duplication and ensuring feature parity (skeletons, safe word breaking, rich reporting chain, dotted-line visibility, and inline actions).

### ADR-019: Global Realtime Activity (`/api/v1/realtime/hub`), Core Identity Directory & Smart/Dumb Chat Module
- **Context:** BuzMag needed a first-class realtime Chat module (`primary` #2) sharing a single app-wide SignalR hub (`/api/v1/realtime/hub`), online presence snapshots (`/api/v1/realtime/presence`), Identity user resolution (`Identity` tag), and private file attachments (`Files` tag) without coupling modules or leaking multi-tenant caches.
- **Decision:**
  - **Core Global Realtime (`src/core/realtime/`):** Mount `useRealtimeActivity()` once in `ShellRuntime` to manage one `HubConnection` at `/api/v1/realtime/hub` (or an in-process mock event bus only when `useMockDomainApis()` is true: `VITE_USE_MOCK_API=true && VITE_AUTH_MODE=mock`), track reference-counted channel joins (`RealtimeHubManager`), batch presence queries (`usePresenceLookup` -> `GET /api/v1/realtime/presence`), and store connection + presence in RAM-only `useRealtimeStore`.
  - **Core Identity Directory (`src/core/identity/`):** Seed active users via `searchUsers`/`listUsers` with on-demand `getUser` fallback (`useResolveUsers`, `useIdentityUserSearch`), and hydrate the shell user's real backend UUID/name/avatar from `GET /api/v1/identity/profile` (`getCurrentUserProfile`) + OIDC `sub` whenever OIDC is active.
  - **Shell `hideSecondaryNav`:** Add `ModuleDefinition.hideSecondaryNav?: boolean` so Chat hides the shell's desktop `SecondarySidebar`, expand button, and `MobileSectionTabs` while preserving the user's persisted `isSidebarCollapsed` preference for other modules.
  - **Smart/Dumb Chat (`src/modules/chat/`):** Separate `hooks/` + `containers/` (Smart wiring) from pure presentational `components/` (Dumb JSX) and normalize all untyped `unknown` Chat/Files/Presence responses in `adapters/`.
- **Consequences:** Navigating across BuzMag keeps one persistent SignalR connection (updating `badge:chat` globally), Chat components stay small and testable, and all real-time/user/presence primitives are reusable across future modules.

### ADR-020: Full-Viewport `WorkspaceTableShell` & Core `DataGrid` Unification (`fillViewport` + Sticky Headers)
- **Context:** Domain table pages in `organization` and `workflows` previously stacked `PageShell`, `PageHeader` (eyebrow, title, description, meta, actions), and `Panel` (title, description) above the table, consuming significant vertical space, while `OrgDataTable` duplicated `DataGrid`'s `floatingActions = true` convention inside `src/modules/organization/`. Meanwhile `OrgChartPage` used a 2-row toolbar and `calc(100dvh - 21.5rem)` canvas height inside `PageShell`/`Panel`.
- **Decision:**
  - **Core `DataGrid` (`src/core/components/ui/data-grid.tsx` & `table.tsx`):** Default `floatingActions = true` globally on `DataGrid`, add `noWrapper` to `Table`, and add `fillViewport?: boolean` to `DataGrid` so desktop (`>= md`) pins the toolbar at top, pins pagination at bottom, and scrolls the table body vertically/horizontally in a single scroll container with a sticky `TableHeader` (`sticky top-0 z-20`).
  - **Core `WorkspaceTableShell` (`src/core/components/ui/page-kit.tsx`):** Provide an edge-to-edge `flex-1` workspace shell with a slim 1-line utility bar (`meta` + `actions`) and optional collapsible `summary` strip (used by Workflows `MetricCard` rows via persisted `useWorkflowsStore.showListStats`).
  - **Retire `OrgDataTable`:** Delete `src/modules/organization/components/org-data-table.tsx` so Organization, Workflows, and all future modules import core `DataGrid` directly.
  - **Full-Page `OrgChartPage`:** Remove `PageShell`/`PageHeader`/`Panel` chrome and consolidate all scoping, display (`Display ▾`), hierarchy (`Tree ▾`), utility icons (`Fit`, `Refresh`, `Legend`, `Copy Link`), and creation (`+ New ▾`) actions into a single unified `OrgChartToolbar` row above the `flex-1` React Flow canvas.
- **Consequences:** All CRUD and telemetry table pages maximize vertical workspace density with consistent sticky headers and floating row actions, and the Organization Chart maximizes graph workspace while keeping every control one click away.

### ADR-021: Core Backend Lookup Library (`src/core/components/lookups/`), shadcn/ui Wrapping Rule & HRM Employee/Employment/Contract Architecture
- **Context:** Backend-fetching dropdown selectors were duplicated inline across `organization` and `workflows` modules, while `hrm` needed Employee Directory (`/hrm/employees` with Identity account binding), Employments (`/hrm/employments` with full-page drilldown and embedded Contracts), reusable Employee/Identity selectors, and API-ready HRM enum dropdowns without modifying `shadcn/ui` primitives directly.
- **Decision:**
  - **shadcn/ui Wrapping Rule:** Never edit `src/core/components/ui/*` primitives directly for custom behavior or domain styling; wrap them in reusable core/feature components so `shadcn/ui` updates stay conflict-free.
  - **Core Scoping & Drafts:** Lift `useTenantScope` / `scopedQueryOptions` / `useScopedInvalidate` to `src/core/api/scoped-query.ts` and `useEntityAutoDraft` to `src/core/hooks/use-entity-auto-draft.ts`.
  - **Core Backend Lookups (`src/core/components/lookups/`):** Provide `LookupSelect` (wrapping `Select`) and `AsyncSearchLookupSelect` (wrapping `Combobox`) plus 12 migrated Organization/Workflow lookups, `EmployeeLookupSelect` (`getEmployeeLookupsQueryOptions`), `UserAccountSelect` (`useIdentityUserSearch` + `useResolveUsers`), and 7 TanStack Query-backed SmartEnum adapters (`hrm-enum-lookups.tsx`, seeded with C# `SmartEnum<string>` keys/metadata for 1-line Phase 2 API swap).
  - **HRM Pages:** Wire `employees-page.tsx` (`Employees` tag + Identity bind/unbind) and `employments-page.tsx` (`Employments` tag + inline `?inspectId` drilldown hosting embedded `Contracts` CRUD/Activate/Renew/Terminate/Map).
- **Consequences:** Every backend lookup is centrally cached, tenant-isolated, and reusable across all modules; `shadcn/ui` primitives remain untouched and updatable.

