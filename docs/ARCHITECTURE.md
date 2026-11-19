# BuzMag — Architecture Notes

This document explains how the BuzMag app shell is assembled, how data-driven contracts and Kubb OpenAPI hooks connect, and the deliberate architectural decisions behind the codebase. For concise decision records and living module status, see [Living Memory](memory/MEMORY.md) and [Architecture Decisions](memory/DECISIONS.md).

---

## 1. Intent

BuzMag is a **data-driven SPA shell** for a modular ERP. The backend owns the module tree,
menus, permissions, feature flags, tenant branding and locale. The client owns rendering,
routing, memory, resilience and the responsive experience.

Two experiences share one route tree and one state model:

- **Desktop (≥ 1024px):** VS Code Mini Rail + YouTube-style sectioned secondary navigation +
  top breadcrumb/search bar.
- **Mobile (< 1024px):** 5-slot shadcn floating dock + 2-line section selector +
  horizontally scrollable section tabs + searchable bottom sheet for all modules and widget tab.

---

## 2. Shell Zones

| Zone | Desktop | Mobile | Implementation |
| :--- | :--- | :--- | :--- |
| 0. Impersonation banner | Full-width amber bar | Compact amber bar | `core/components/shell/impersonation-banner.tsx` |
| 1. App logo | Top of the rail, `h-14 w-16` | Top bar, right cluster | `shell-logo.tsx` |
| 2. Primary navigation | Mini Rail (`w-16`): 5 primary, pinned, More popover, profile at bottom | 5-slot shadcn dock: 3 primary + latest overflow + All | `desktop/mini-rail.tsx`, `mobile/mobile-floating-dock.tsx` |
| 3. Secondary navigation | Sectioned sidebar (`w-60`, collapsible `Cmd/Ctrl+B`) + widget slot | Scrollable tabs for the active section | `desktop/secondary-sidebar.tsx`, `mobile/mobile-section-tabs.tsx` |
| 4. Top bar | Breadcrumb · command search · theme · notifications | 2-line section selector · search · bell · logo · avatar | `desktop/top-bar.tsx`, `mobile/mobile-top-bar.tsx` |
| 5. Profile | Bottom of the rail | Top bar | `profile-menu.tsx` |
| 6. Module widget | Bottom of the sidebar | More sheet (`Widget` tab) | `core/registries/module-widget-registry.tsx`, `mobile/mobile-more-sheet.tsx` |
| 7. Content | Route outlet, error boundary, deep-linked state | Same, with dock clearance | `core/components/shell/app-shell.tsx`, `routes/workspace-route.tsx` |

The logo row and the top bar are both `h-14`; the rail content and the sidebar begin on the
same horizontal line, so the shell reads as one continuous frame.

---

## 3. Bootstrap Sequence

`index.html` ships a pure HTML/CSS splash (`#app-splash-screen`) that paints before any
JavaScript. After React mounts:

1. **Auth** — `AppAuthProvider` selects OIDC (when configured) or a local demo session.
   OIDC redirects to the IdP; the demo session auto-signs in. If an unauthorized user
   enters via a deep link, `saveReturnUrl` stores the relative URL in `sessionStorage`
   (`buzmag.auth.returnUrl`) before the authorize flow starts.
2. **Parallel queries** — `ShellBootstrap` fires four `useQueries` calls:
   `/api/user/profile`, `/api/tenant/config`, `/api/system/modules`, `/api/notifications`.
3. **Hydration & return URL** — profile, tenant, modules, role, impersonation and locale are
   written into `useShellConfigStore`; notifications hydrate `useNotificationStore`. After
   hydration, `popReturnUrl` removes any pending `buzmag.auth.returnUrl` from `sessionStorage`
   and restores the deep link before mounting the router.
4. **DOM context** — `useThemeSync` applies the dark class, density font size, `--radius`,
   tenant/personal CSS variables and `lang`; `i18n` switches language.
5. **Reveal** — the splash fades and is removed; the router renders only after the store is
   hydrated, preventing a flash of unthemed or unauthorised UI.

Refetches after a tenant/role/impersonation change keep the shell mounted (no splash flash).

---

## 4. Data Contracts, Dev Mock & Kubb Codegen

- **Shell contracts (`src/core/api/contracts.ts`):** Define `UserProfile`, `TenantConfig`, `SystemModulesResponse`, `ModuleDefinition`, `MenuSectionDefinition`, `MenuItemDefinition`, and `NotificationItem`.
- **Dual-mode shell bootstrap (`src/core/api/shell-queries.ts`):** Controlled by `VITE_USE_MOCK_API`:
  - `true` (dev default): reads `mock-backend.ts` + localized EN/TH `fixtures.ts` (simulated latency, 3 tenants, 3 demo roles, impersonation personas).
  - `false` (live server): calls `/api/*` via `httpClient`.
- **Kubb OpenAPI codegen (`kubb.config.ts`):** Generates TypeScript types, Zod v4 schemas, Axios clients (via `src/core/utils/kubb-client.ts` -> `httpClient`), and TanStack Query v5 hooks/options from `openapi/v1.json` into `src/core/api/generated/{types,zod,clients,hooks}` grouped by tag (`npm run api:generate`).
- **Tenant-scoped queries:** Shell query keys explicitly include `tenantId`, `language`, and effective user. Kubb-generated `*QueryOptions` are wrapped with `scopedQueryOptions(scope, ...)` (`src/modules/organization/hooks/use-org-query.ts`) so switching tenant or impersonation never serves stale cached rows.

---

## 5. Routing and URL Policy

TanStack Router is code-based (`src/routes/router.tsx`):

- `/` -> resolves the first authorized module/menu and redirects.
- `/$moduleId` -> module default or the remembered menu.
- `/$moduleId/$menuId` -> workspace view with a normalized `WorkspaceSearch` schema (`section`, `tab`, `q`, `inspectId`, `status`, `period`, `legalEntityRefId`, `orgUnitRefId`, `group`, `country`, `functionType`, `familyRefId`, `jobGradeRefId`, `module`, `action`).

Clean URL policy is enforced by construction: tenant, locale, bearer token and
impersonation are never route segments. They are injected as headers by
`core/utils/http-client.ts`.

| Interaction | History mode | Evidence |
| :--- | :--- | :--- |
| Section / menu / tab / filter / search | `replace: true` | `useShellNav`, `useOrgSearchNav`, `updateSearch` in pages |
| Detail drawer / inspection (`inspectId`) | `push` | `updateSearch({ inspectId }, false)` |
| Module switch (rail, dock, palette) | `replace: true` | `openModule` |
| Browser Back while a drawer is open | Closes the drawer | Verified via CDP: `history.back()` removes `inspectId` |

---

## 6. Navigation Memory

`useNavigationMemoryStore` stores one snapshot per module:

    { selectedSectionId, selectedMenuId, lastFullPath }

- Navigating inside a module records the snapshot.
- Switching to another module and back restores the section, menu and full path.
- Only `isSidebarCollapsed` is persisted to `localStorage`; the memory map is RAM-only and resets on a hard refresh.
- Domain modules can keep auxiliary RAM state (e.g., `useOrganizationStore` tracks per-feature pagination and section selection scoped by `tenantId:effectiveUserId`).

---

## 7. Theme, Density and Branding

Three-tier precedence:

1. Personal override (profile / in-session choice).
2. Tenant palette (`/api/tenant/config`).
3. Neutral default tokens in `src/index.css`.

`core/utils/theme-density-engine.ts` toggles the `.dark` class, sets `color-scheme`, root font size,
`--radius` and CSS custom properties. It computes a readable `--primary-foreground` from the
primary color and cleans up stale tenant variables. Density matches the blueprint:

| Mode | Root font size | Radius |
| :--- | :--- | :--- |
| `comfortable` | `16px` | `0.75rem` |
| `normal` | `14px` | `0.5rem` |
| `compact` | `12px` | `0.25rem` |

Because Tailwind spacing uses `rem`, the entire shell scales proportionally.

---

## 8. Access Control

- Backend permission rules are turned into a CASL ability once per profile.
- Navigation is pre-filtered by `filterVisibleModules` / `filterVisibleItems` using permissions **and** feature flags, so hidden items never render in the rail, sidebar, dock, mobile sheet or command palette.
- `AccessGuard` wraps routes/pages for defence in depth; CASL `<Can>` gates inline actions.
- Changing role (profile menu) re-fetches the profile under a role-scoped query key, rebuilding the ability and filtering navigation immediately.
- Impersonation swaps permissions for the delegated read-only set and renders `ImpersonationBanner`.

Feature flags used by the mock contract: `admin_console`, `ai_copilot`, `po_workflow_v2`.

---

## 9. Resilience

| Mechanism | Implementation |
| :--- | :--- |
| Content crash isolation | `ContentBoundary` around the outlet, resets on route change |
| Widget crash isolation | `WidgetBoundary` inside `ModuleWidgetSlot` |
| Command palette crashes | `CommandBoundary` |
| Notification rendering crashes | `NotificationBoundary` |
| Unsaved form protection | `useAutoDraftForm` + `useOrgAutoDraft` + `idb-keyval`, keyed by `tenant/user/route/draft` |
| Cross-tab tenant/impersonation | `BroadcastChannel` -> `queryClient.clear()` + store re-hydration |
| Real-time events | `@microsoft/fetch-event-source` with auth + tenant headers |
| Demo real-time | Deterministic badge/notification ticker when mock mode is on |
| Cache tenancy | `shellQueryKeys` and `scopedQueryOptions` include tenant, language, and effective user |

---

## 10. Modules & Extending the Shell

1. **Data-driven menus:** Add modules/menus to the backend contract (or `fixtures.ts` for dev mock). Unregistered menus automatically render `ContractViewPage`.
2. **Domain modules (`src/modules/*`):**
   - `organization` — 10 full CRUD/tree/grid pages backed by Kubb hooks, `OrgDataTable` (`DataGrid`), `useOrgModulePage`, `useOrgAutoDraft`, `useOrganizationStore`, and Kubb Zod v4 schemas.
   - `dashboard`, `sales`, `accounting`, `inventory`, `hrm` — 5 reference pages + 4 lazy sidebar widgets.
   - `workflows` — 3 scaffold pages (`definitions`, `running`, `labels`) via `WorkflowPageScaffold`; `assignment` falls back to `ContractViewPage`.
3. **Registries:** Register lazy pages in `src/core/registries/page-registry.tsx` (`moduleId:menuId`) and lazy widgets in `src/core/registries/module-widget-registry.tsx` (`registryKey`).

---

## 11. 4-Tier AI Agent Memory & Obsidian Vault

To prevent context bloat and repeated repository scanning, project documentation is organized as a shared Human + AI 4-Tier vault:
- **Tier 0 (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`):** Always-on role, anti-crawl guardrails, invariants, and write-back triggers.
- **Tier 1 (`skills/buzmag-project/DIGEST.md`):** 60-second operational capsule and task routing table.
- **Tier 2 (`skills/buzmag-project/`, `skills/buzmag-kubb-data/`, `skills/buzmag-ui-module/`):** Progressive-disclosure skills and `references/`.
- **Tier 3 (`docs/memory/MEMORY.md`, `DECISIONS.md`, `LEARNINGS.md`):** Living module matrix, ADRs, and debugging learnings, synced via `npm run skill:check`.

---

## 12. Deliberate Decisions & Verification Log

See [Architecture Decisions](memory/DECISIONS.md) (`ADR-001` through `ADR-010`) and [Engineering Learnings](memory/LEARNINGS.md) for the structured log.

Environment: Windows, Node 24, Vite 8, React 19, headless Chrome via CDP.
- `npm run typecheck` — clean under strict TypeScript 7 (`noUnusedLocals`, `noUnusedParameters`).
- `npm run build` — production bundle succeeds; module pages split into lazy chunks.
- `npm run skill:check` — verifies all skills, adapters, memory notes, Markdown links, and token budgets.
- Dev and production builds rendered at **1440×980** and **390×844** with **no console errors**; module memory, drawer push/back, command palette, theme/density, and deep links verified via CDP (`docs/screenshots`).
