# Architecture & UX Decision Log (ADRs)

> Persistent record of architectural, structural, and UX decisions for `BuzMag-Client`.
> Keep entries concise. Update existing ADRs when decisions evolve rather than creating conflicting duplicates.

---

## ADR-001: Thin TanStack Router Files + Feature Slice Architecture

- **Status**: Active
- **Decision**: Keep `src/routes/**` strictly limited to `createFileRoute`, search/param validation, and loaders. Place route page views and containers under `src/components/<feature>/{routes,containers}`, presentational components under `src/components/<feature>/`, React Query/UI hooks in `src/hooks/use-*.ts`, and pure domain parsers/helpers in `src/lib/<feature>/`.
- **Rationale**: Prevents bloated route files, keeps lazy route splitting clean, and guarantees compliance with `eslint/max-lines` (`<= 250`).

## ADR-002: Strict Maintainability & Complexity Ceilings (`oxlint` + `sonarjs`)

- **Status**: Active
- **Decision**: Enforce hard limits in `.oxlintrc.json`:
  - `<= 250` non-blank, non-comment lines per file
  - `<= 100` lines per function
  - Cyclomatic complexity `<= 10`, SonarJS cognitive complexity `<= 15`
  - Nesting depth `<= 3`, max parameters `<= 4` (prefer an options/props object)
- **Rationale**: Small, composable functions and subcomponents are easier to test, review, and reason about for both humans and AI agents with fewer context tokens.

## ADR-003: Immutable Generated Code & `shadcn/ui` Primitive Boundary

- **Status**: Active (Enforced by `.agents/hooks.json` `PreToolUse`)
- **Decision**: Never manually edit, lint-fix, or split:
  - TanStack Router's `src/routeTree.gen.ts` or `*.gen.ts(x)`
  - Kubb-generated code under `src/api/generated/**` or `src/gen/**` (`kubb.config.ts` sets `output.clean: true`)
  - `shadcn/ui` primitives under `src/components/ui/**`
- **Rationale**: Codegen overwrites manual edits on regeneration, and editing vendored UI primitives makes upstream upgrades fragile. Wrap or compose UI primitives inside `src/components/<feature>/` and extend API behavior in `src/api/client.ts` or `src/lib/<feature>/*-parsers.ts`.

## ADR-004: Mobile-First `Drawer` Over Modal Popups & Menus

- **Status**: Active
- **Decision**: On mobile viewports (`useIsMobile()` from `@/hooks/use-mobile`), ALWAYS render interactive overlays—popups, forms, additional/contextual menus, and detail/information panels—using `@/components/ui/drawer` (`swipeDirection="down"`, `showSwipeHandle`) instead of centered modal `Dialog`, side `Sheet`, or cramped popups/dropdowns. Brief destructive confirmations (`AlertDialog`) are the sole exception.
  - **Form/Action Modal**: Desktop `Dialog` -> Mobile `Drawer` (reference: `src/components/chat/chat-responsive-modal.tsx`, `src/components/files/file-upload-dialog.tsx`).
  - **Info/Detail Side Panel**: Desktop `Sheet` -> Mobile `Drawer` (reference: `src/components/chat/chat-responsive-panel.tsx`, `src/components/files/file-details-sheet.tsx`).
  - **Mobile Extra Menu / Action Sheet**: Mobile bottom `Drawer` (reference: `src/components/chat/chat-mobile-message-drawer.tsx`, `src/components/shell/mobile-profile-drawer.tsx`).
- **Rationale**: Bottom swipeable drawers provide native thumb reach, natural swipe-to-dismiss ergonomics, and better small-screen viewport handling than centered modals or tiny popovers.

## ADR-005: SignalR Realtime Sync via Pure Query Cache Updaters

- **Status**: Active
- **Decision**: Manage SignalR hub lifecycle centrally in `src/lib/realtime/` and `src/components/realtime/realtime-provider.tsx`. Feature realtime hooks (e.g., `src/hooks/use-chat-realtime-sync.ts`) apply incoming payloads to TanStack Query caches through pure updater helpers in `src/lib/<feature>/*-cache-updaters.ts`.
- **Rationale**: Keeps realtime hooks shallow, testable, and under complexity limits while avoiding redundant API refetches.

## ADR-006: Organization Module Dual Detail Pattern, Configurations Section & Shared Legal Entity Context

- **Status**: Active
- **Decision**: Structure the `Organization` module (`/organization/*`) into three API-backed sidebar sections (`src/adapters/shell-organization-module.ts`):
  - `Structure`: Legal Entities, Organization Units (Tree + Table), Cost Centers
  - `Job & Positions`: Positions (Directory + Vacancy & Capacity), Jobs
  - `Configurations`: Unit Types, Job Families, Job Grades (CRUD lookup tables), and Reference Types (read-only system catalogs for Function Types, Job Level Categories, Document Types, and Delegation Types)
    Default row/node click opens a responsive slide-over detail panel (`Sheet` on desktop, `86dvh` swipeable `Drawer` on mobile), while an explicit **"Open full detail"** action navigates to dedicated `/organization/<resource>/$refId` routes sharing the exact same detail body components. Persist the active `LegalEntityRefId` across Structure & Positions via `OrganizationContextProvider` (`sessionStorage`).
- **Rationale**: Grouping manageable lookup tables (`Unit Types`, `Job Families`, `Job Grades`) and read-only system type catalogs (`Reference Types`) under a dedicated `Configurations` sidebar section keeps operational workspaces uncluttered while giving administrators a single place to manage reference data.

## ADR-007: People Core 3-View Module, PDPA-Gated Sensitive Tab & Position Incumbents Integration

- **Status**: Active
- **Decision**: Structure the `People` module (`/people/*`, `src/adapters/shell-people-module.ts`) around three API-backed workspaces (`Persons`, `Workers`, `Transactions`), sharing `OrganizationContextProvider` (`activeLegalEntityRefId` in `sessionStorage`) and the dual slide-over + `/people/{persons,workers}/$refId` full-detail pattern (`src/components/people/`). Gate `GET /api/v1/people/persons/{personRefId}/sensitive` behind an explicit **"Reveal Sensitive Profile"** action inside `PersonSensitiveTab`, and surface occupying workers directly on Organization's Position detail view (`PositionIncumbentsTab` via `useGetPositionIncumbents`).
- **Rationale**: Keeps the People sidebar focused on core workforce entities while respecting PDPA audit boundaries on sensitive demographics/IDs and linking organizational seats to live worker assignments.

## ADR-008: Multi-Kind React Flow Elsa 3.8 Workflows Studio & Execution Viewer

- **Status**: Active
- **Decision**: Structure the `Workflows` module (`/workflows/*`, `src/adapters/shell-workflows-module.ts`) into `Definitions`, `Running`, and `Labels` workspaces with deep-link React Flow views (`/workflows/definitions/$definitionId` & `/workflows/running/$instanceId`) that auto-collapse desktop secondary nav and use `useImmersiveMobileShell` + `86dvh` swipeable bottom `Drawer`s on mobile (`src/components/workflows/`). Support creating, authoring, inspecting, drilling into subflows, and viewing live executions for all three Elsa 3.8+ container kinds:
  - `Elsa.Flowchart`: multi-port `ElsaActivityNode` graph with `connections[]` and `elkjs` layered auto-layout (`LR` default).
  - `Elsa.Sequence`: ordered linear `ElsaSequenceStepNode` pipeline (`activities[]`, no `connections`) with automatic chain edges, move up/down, insert-after, drag-to-reorder, and `TB`/`LR` layout (`TB` default).
  - `Elsa.StateMachine`: canonical Elsa 3.8 `{ initialState, states[], transitions[] }` model (`ElsaStateNode` cards + selectable transition edges), derived terminal states (`outboundCount === 0`), cascade rename, globally unique trigger IDs, dedicated **State Inspector** (`On Entry` / `On Exit` slots + ordered outbound transitions), and causal **`WHEN → ONLY IF → THEN → TO` Transition Inspector** (trigger slot, JS/Literal/Liquid guard condition, action slot/subflow).
  - Subflow drill-down supports activity embedded slots, nested `Sequence`/`Flowchart` containers (switchable via breadcrumb), State `Entry`/`Exit`, and Transition `Action`.
- **Rationale**: Delivers complete multi-kind Elsa 3.8 authoring parity natively inside BuzMag's design system and Mobile `Drawer`-first UX.

## ADR-009: Admin Console Consolidation, Master Data Workspaces & Reusable Async OptionSelect

- **Status**: Active
- **Decision**: Consolidate Identity UI under `src/components/admin-console/{identity,master-data,shared,routes}` (`src/adapters/shell-admin-console-module.ts`) and expose 5 grouped tabbed Master Data workspaces under the `"Master data"` sidebar section (`/admin-console/{geography,currencies,finance,uom,sequences}`). Document number generation endpoints (`generateDocumentNumber*`) are strictly excluded from user UI (reserved for system/jobs); only read-only dry-run preview and counter seeding are exposed. Provide reusable `OptionSelect` (`src/components/shared/option-select.tsx`) and typed `MasterDataEnumSelect` / `MasterDataLookupSelect` (`src/components/shared/master-data-select.tsx`) supporting single/multi-select, debounced server search, infinite scroll pagination (`useInfiniteQuery`), long caching (`30m` enums / `15m` lookups), and Mobile `Drawer`-first UX.
- **Rationale**: Eliminates duplicated admin chrome, provides a unified management surface for all 12 Master Data catalogs, and gives every module a fast, cached, searchable selector for slow-changing reference data.

## ADR-010: Holiday Calendars Split Master-Detail, People Time Attendance & Leave Workspaces

- **Status**: Active
- **Decision**:
  - **Master Data — Holiday Calendars** (`/admin-console/holiday-calendars`): Split Master-Detail desktop workspace (`Drawer` on mobile) with List & 12-Month Visual Year Grid views, yearly entry management, and Year Cloning; expose reusable `HolidayCalendarSelect` (`src/components/shared/holiday-calendar-select.tsx`) wired into Organization Legal Entities & Tax Branches (`use-org-holiday-calendar.ts`).
  - **People — Time & Attendance** (`/people/shifts-schedules`, `/people/roster`): Add `"Time & Attendance"` sidebar section featuring Shift Definitions (color, overnight, half-day splits), Work Schedule Templates with interactive Pattern Day Builder, and a Hybrid Roster workspace (Single-Worker Monthly Resolved Calendar + Multi-Worker Weekly Roster Matrix + Bulk Publish).
  - **People — Leave** (`/people/leave-requests`, `/people/leave-balances`, `/people/leave-setup`): Add `"Leave"` sidebar section featuring Leave Types, Policies & Tenure Entitlement Rules, Elsa Workflow Bindings, Leave Balances with paginated Audit Ledger + Accrue/Adjust modals, and Leave Requests with debounced live `previewLeaveRequest`, Files API attachment upload, lifecycle actions, and Elsa workflow instance deep-links. Surface compact **Schedule** and **Leave** tabs inside `WorkerDetailContent`.
- **Rationale**: Delivers cohesive end-to-end workforce time & leave operations while preserving strict `oxlint`/`sonarjs` maintainability limits and Mobile `Drawer`-first UX.

## ADR-011: Status-First Workflow Running Inspect View & Progressive Disclosure

- **Status**: Active
- **Decision**: Upgrade the Workflows Running Inspect view (`/workflows/running/$instanceId`) around a unified 5-state semantic execution language (**Done**, **Waiting**, **Running**, **Failed**, **Not reached**) inferred across `StateMachine`, `Flowchart`, and `Sequence` runs (`src/lib/workflows/elsa-execution-{helpers,sm-inference,inference,story,summary}.ts`).
  - Fix overlay aggregation to rank `Completed > Canceled` and match active `WorkflowState.bookmarks` so transitions that succeed after earlier canceled loop cycles render accurately, and infer visited/waiting StateMachine states and slot-less bridge transitions even when states have no `entry`/`exit` activities.
  - Default the workspace to a business-friendly story first: top **Status & Journey Bar** (`InstanceStatusJourneyBar`) with plain-English headline, clickable chronological path chips, and `Focus active` / `Jump to error`; left **Execution Story** (`Story` with consecutive loop grouping & expand-on-click vs. `Raw Log`); center canvas with **`Full Map` | `Path Taken` | `Linear Journey`** switcher and floating `Key` legend; and a right **Friendly Inspector** collapsed initially on desktop and auto-opening on node/edge/milestone selection with collapsible `Technical Telemetry & JSON`.
  - Keep Studio editor rendering unchanged and enforce Mobile `Drawer`-first UX (`ADR-004`).
- **Rationale**: Lets non-technical and technical users immediately grasp where a workflow is, how it got there, and what action it is waiting on without wading through raw Elsa engine events, while preserving full debugging depth on demand.

## ADR-012: Document-based approvals and review permissions

- **Status**: Active
- **Decision**: Give documents submitted on behalf of the current user their own /approvals/delegated route and show the initiator in each row. Map taskId to documentRefId and assignmentId to reviewRefId. Use the Approvals Kubb clients for inbox counts, submissions, direct detail, actions and audit logs. Check canAct, canComment and canWithdraw separately and confirm the current review before submitting a decision. Require applied === true for decision success. Invalidate tenant/user-scoped queries after mutations and retain workflow.task realtime invalidation.
- Match list paths and task origins to inbox, reviewed, sent and delegated. After an applied decision, replace the current task URL with from=reviewed and the submitted review ID as assignmentId. Keep comments and withdrawals in their original context.
- Use /approvals/reviewed for personal history. Filter inbox/history by ReviewStatus=Reviewed on the server, keep document status separate, and open the exact review as a read-only record.
- Keep filters separate for the inbox, reviewed tasks, sent and delegated lists in the approvals layout, reset them on tenant or user changes, and place review actions before history on narrow screens.
- Keep dynamic document and result data in collapsed disclosures with original keys and values. Show review stages below the document data, outside the Activity and Attempts tabs that follow.
- **Rationale**: Direct links work independently of pagination and stale links cannot submit decisions for a different review.

## ADR-013: Clone workflow from Studio

- **Status** Active
- **Decision** Reuse the responsive creation form with the source type fixed and editable name and description. Save the current graph as a new unpublished version 1 definition and open it with fresh Studio history.
- **Rationale** The copy keeps activity references intact and can be edited independently of the source.

## ADR-014: Workflow clone destinations

- **Status** Active
- **Decision** Default to creating a new workflow. For an existing destination, exclude the source and read-only workflows, require a separate review and replacement action, and save with the destination identity, name and description without publishing.
- **Rationale** Users can reuse a workflow design while keeping references to the destination and avoiding accidental draft replacement.

## ADR-015: Production frontend deployment

- **Status** Active
- **Decision** Build the SPA with public Vite arguments in deploy/docker/compose.yaml and serve it with unprivileged Nginx behind a host HTTPS proxy.
- **Rationale** This keeps the build toolchain and local environment files out of the runtime image while supporting direct navigation to client routes.
