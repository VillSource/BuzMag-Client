# BuzMag — Architecture Notes

This document explains how the BuzMag app shell is assembled, which parts of the
blueprint are implemented in code, and the deliberate decisions taken while building it.

---

## 1. Intent

BuzMag is a **data-driven SPA shell** for a modular ERP. The backend owns the module tree,
menus, permissions, feature flags, tenant branding and locale. The client owns rendering,
routing, memory, resilience and the responsive experience.

Two experiences share one route tree and one state model:

- **Desktop (≥ 1024px):** VS Code Mini Rail + YouTube-style sectioned secondary navigation +
  top breadcrumb/search bar.
- **Mobile (< 1024px):** Material Design 3 floating dock + 2-line section selector +
  horizontally scrollable section tabs + bottom sheet for all modules.

---

## 2. Shell zones

| Zone | Desktop | Mobile | Implementation |
| :--- | :--- | :--- | :--- |
| 0. Impersonation banner | Full-width amber bar | Compact amber bar | core/components/shell/impersonation-banner.tsx |
| 1. App logo | Top of the rail, h-14 w-16 | Top bar, right cluster | shell-logo.tsx |
| 2. Primary navigation | Mini Rail (w-16): 5 primary, 3 pinned, More popover, profile at bottom | MD3 dock: 4 primary + latest non-primary + All | desktop/mini-rail.tsx, mobile/mobile-floating-dock.tsx |
| 3. Secondary navigation | Sectioned sidebar (w-60, collapsible Cmd/Ctrl+B) + widget slot | Scrollable tabs for the active section | desktop/secondary-sidebar.tsx, mobile/mobile-section-tabs.tsx |
| 4. Top bar | Breadcrumb · command search · theme · notifications | 2-line section selector · search · bell · logo · avatar | desktop/top-bar.tsx, mobile/mobile-top-bar.tsx |
| 5. Profile | Bottom of the rail | Top bar | profile-menu.tsx |
| 6. Module widget | Bottom of the sidebar | More drawer | core/registries/module-widget-registry.tsx, mobile/mobile-more-sheet.tsx |
| 7. Content | Route outlet, error boundary, deep-linked state | Same, with dock clearance | core/components/shell/app-shell.tsx, routes/workspace-route.tsx |

The logo row and the top bar are both h-14; the rail content and the sidebar begin on the
same horizontal line, so the shell reads as one continuous frame.

---

## 3. Bootstrap sequence

index.html ships a pure HTML/CSS splash (#app-splash-screen) that paints before any
JavaScript. After React mounts:

1. **Auth** — AppAuthProvider selects OIDC (when configured) or a local demo session.
   OIDC redirects to the IdP; the demo session auto-signs in. If an unauthorized user
   enters via a deep link, `saveReturnUrl` stores the relative URL in `sessionStorage`
   (`buzmag.auth.returnUrl`) before the authorize flow starts.
2. **Parallel queries** — ShellBootstrap fires four useQueries calls:
   /api/user/profile, /api/tenant/config, /api/system/modules, /api/notifications.
3. **Hydration & return URL** — profile, tenant, modules, role, impersonation and locale are
   written into useShellConfigStore; notifications hydrate the notification store. After
   hydration, `popReturnUrl` removes any pending `buzmag.auth.returnUrl` from `sessionStorage`
   and restores the deep link before mounting the router.
4. **DOM context** — useThemeSync applies the dark class, density font size, --radius,
   tenant/personal CSS variables and lang; i18n switches language.
5. **Reveal** — the splash fades and is removed; the router renders only after the store is
   hydrated, preventing a flash of unthemed or unauthorised UI.

Refetches after a tenant/role/impersonation change keep the shell mounted (no splash flash).

---

## 4. Data contracts

src/core/api/contracts.ts mirrors the platform OpenAPI shapes. The important ones:

    SystemModulesResponse {
      primary: ModuleDefinition[];
      pinned: ModuleDefinition[];
      more: ModuleDefinition[];
    }

    ModuleDefinition {
      id; code; title; icon; defaultPath; shortcut?;
      requiredPermission?; featureFlag?;
      widget?: { registryKey; props? };
      sections: MenuSectionDefinition[];
    }

    MenuItemDefinition {
      id; title; path; icon?; badgeKey?; shortcut?;
      requiredPermission?; featureFlag?; contextActions?;
    }

src/core/api/fixtures.ts is a fully localized mock of that contract (English + Thai menu
labels). src/core/api/mock-backend.ts adds latency and resolves role/impersonation
permissions. src/core/api/shell-queries.ts is the only switch between mock and HTTP.

Query keys are always tenant + language + effective user scoped, e.g.
['shell','profile', tenantId, role, language, impersonatedUserId].

---

## 5. Routing and URL policy

TanStack Router is code-based (src/routes/router.tsx):

- / → resolves the first authorized module/menu and redirects.
- /$moduleId → module default or the remembered menu.
- /$moduleId/$menuId → workspace view with a normalized search schema.

    interface WorkspaceSearch {
      section?: string;
      tab?: string;
      q?: string;
      inspectId?: string;
      status?: string;
      period?: string;
    }

Clean URL policy is enforced by construction: tenant, locale, bearer token and
impersonation are never route segments. They are injected as headers by
core/utils/http-client.ts.

| Interaction | History mode | Evidence |
| :--- | :--- | :--- |
| Section / menu / tab / filter / search | replace: true | useShellNav, updateSearch in pages |
| Detail drawer / inspection (inspectId) | push | updateSearch({ inspectId }, { replace: false }) |
| Module switch (rail, dock, palette) | replace: true | openModule |
| Browser Back while a drawer is open | Closes the drawer | Verified via CDP: history.back() removes inspectId |

Example deep links:

- /accounting/invoices?tab=overdue
- /accounting/invoices?tab=overdue&inspectId=INV-2026-0148
- /hrm/employees?tab=on-leave

---

## 6. Navigation memory

useNavigationMemoryStore stores one snapshot per module:

    { selectedSectionId, selectedMenuId, lastFullPath }

- Navigating inside a module records the snapshot.
- Switching to another module and back restores the section, menu and full path.
- Only isSidebarCollapsed is persisted to localStorage; the memory map is RAM-only and
  resets on a hard refresh.
- Verified: /accounting/invoices → Customer Receipts → Alt+4 (Inventory) → Alt+3 returned
  /accounting/receipts?section=receivables.

---

## 7. Theme, density and branding

Three-tier precedence:

1. Personal override (profile / in-session choice).
2. Tenant palette (/api/tenant/config).
3. Neutral default tokens in index.css.

core/utils/theme-density-engine.ts toggles the dark class, sets color-scheme, root font size,
--radius and CSS custom properties. It computes a readable --primary-foreground from the
primary color and cleans up stale tenant variables. Density matches the blueprint:

| Mode | Root font size | Radius |
| :--- | :--- | :--- |
| comfortable | 16px | 0.75rem |
| normal | 14px | 0.5rem |
| compact | 12px | 0.25rem |

Because all Tailwind spacing is rem-based, the entire shell scales proportionally.

---

## 8. Access control

- Backend permission rules are turned into a CASL ability once per profile.
- Navigation is pre-filtered by filterVisibleModules / filterVisibleItems using permissions
  **and** feature flags, so hidden items never render in the rail, sidebar, dock, mobile
  sheet or command palette.
- AccessGuard wraps routes/pages for defence in depth; the CASL Can component gates inline
  actions.
- Changing role (profile menu) re-fetches the profile under a role-scoped query key,
  rebuilding the ability and instantly filtering navigation.
- Impersonation swaps permissions for the delegated read-only set and shows the banner; the
  avatar gets an amber ring and the profile menu shows a read-only chip.

Feature flags used by the mock contract: admin_console, ai_copilot, po_workflow_v2.

---

## 9. Resilience

| Mechanism | Implementation |
| :--- | :--- |
| Content crash isolation | ContentBoundary around the outlet, resets on route change |
| Widget crash isolation | WidgetBoundary inside the lazy widget slot |
| Command palette crashes | CommandBoundary |
| Notification rendering crashes | NotificationBoundary |
| Unsaved form protection | useAutoDraftForm + idb-keyval, keyed by tenant/user/route/draft |
| Cross-tab tenant/impersonation | BroadcastChannel → queryClient.clear() + store re-hydration |
| Real-time events | @microsoft/fetch-event-source with auth + tenant headers |
| Demo real-time | Deterministic badge/notification ticker when mock mode is on |
| Cache tenancy | Every shell query key includes the tenant |

The invoice creation dialog demonstrates the draft lifecycle: 500ms debounce, restore toast,
status indicator, discard, and clear-on-save.

---

## 10. Extending the shell

### Add a module

1. Add the module to the backend contract (or fixtures.ts for the demo) with sections and
   menu items. No shell component changes are needed.
2. Add pages under src/modules/[module]/pages and register them in
   core/registries/page-registry.tsx (key: moduleId:menuId).
3. Optional: add a widget under src/modules/[module]/widgets and register its key in
   core/registries/module-widget-registry.tsx.

Any unregistered menu automatically renders the contract view, so the shell never breaks
when the backend introduces a new view.

### Add a deep-linked page state

Extend WorkspaceSearch, use the page's updateSearch helper with replace: true, and only push
for drill-downs.

---

## 11. Deliberate decisions and gaps

- **Router search instead of nuqs.** TanStack Router's typed validateSearch is the single URL
  source of truth, avoids a second adapter, and supports the required replace/push split. A
  useQueryState-style API can be layered on top without changing routes.
- **No React 19 Activity offscreen trees.** Access to Activity differs across React releases;
  the shell instead keeps per-module state in RAM and unsaved forms in IndexedDB. This avoids
  keeping every visited module mounted.
- **Kubb is represented by contracts, not a generator config.** No OpenAPI document ships
  with this client. contracts.ts matches the generated shapes; dropping in Kubb later only
  changes the API layer.
- **Mock session by default.** The shell must run without an IdP for review; OIDC activates
  via VITE_AUTH_MODE=oidc plus credentials.
- **Reference module pages.** Dashboard, invoices, stock, employees and pipeline are
  implemented; every other authorized menu renders the contract view (intentional shell
  demonstration rather than fake business logic).
- **Workflow scaffolds.** The Workflows module ships four scaffold pages — Definitions and
  Running under Common, Labels and Assignment under Admin. Their routes, access guards and
  search state are live; the data layer, editors and detail drawers are intentionally left to
  the module owner.
- **Boundary enforcement is conventional.** src/modules/* imports only @/core/*. An
  eslint-plugin-boundaries configuration can be added when the repository adopts ESLint.
- **Demo notifications/branding.** Tenant names, figures and notifications are realistic
  fixtures, not production data.

---

## 12. Verification log

Environment: Windows, Node 24, Vite 8, React 19, headless Chrome via CDP.

- npm run typecheck — clean under strict, noUnusedLocals, noUnusedParameters.
- npm run build — production bundle succeeds; dist/index.html ~3.2kB, CSS ~67kB
  (~12kB gzip), main JS ~846kB (~265kB gzip), module pages split into lazy chunks.
- Dev and production builds rendered at **1440×980** and **390×844** with **no console
  errors**.
- Behavioural checks:
  - module memory restored after leaving and re-entering Accounting;
  - drawer push/back closes via browser Back;
  - command palette search "invoice" finds Tax Invoices;
  - Ctrl+B collapses and restores the sidebar;
  - final URLs contain no tenant or locale segments;
  - Workflows menus render at `/workflows/definitions`, `/workflows/running`,
    `/workflows/labels` and `/workflows/assignment` on desktop and mobile, with no horizontal
    overflow; `?status=` survives a reload and is shown in the page contract panel.
- Theme checks: light, dark, and Sahara Logistics (dark + compact + amber) all applied from
  tenant data; persisted overrides survive reload.

Screenshots: [docs/screenshots](./screenshots).
