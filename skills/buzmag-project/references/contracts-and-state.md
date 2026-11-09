# BuzMag Contracts and State

Canonical contracts: `src/core/api/contracts.ts`.
Mock data: `src/core/api/fixtures.ts` and `mock-backend.ts`.
Architecture rationale: `docs/ARCHITECTURE.md`.

## 1. Bootstrap sequence

`src/main.tsx` imports i18n and CSS, then mounts `App`.

1. `AppProviders`: auth provider, query provider, cross-tab sync, CASL ability, tooltip provider, Toaster.
2. `ShellBootstrap` waits for auth and fires four queries:
   - profile
   - tenant config
   - system modules
   - notifications
3. On success it calls `hydrateFromBackend` and hydrates notifications.
4. `useThemeSync` applies the theme/density/language to `<html>`.
5. The splash is removed and only then are children rendered.
6. On tenant/role/impersonation change, queries refetch; the shell stays mounted.

Fatal initial errors show `BootstrapError`; later refetch errors must not blank the shell.

## 2. Core contracts

~~~ts
SystemModulesResponse { primary: ModuleDefinition[]; pinned: ModuleDefinition[]; more: ModuleDefinition[] }

ModuleDefinition {
  id; code; title; icon; defaultPath; shortcut?;
  requiredPermission?; featureFlag?;
  widget?: { registryKey; props? };
  sections: MenuSectionDefinition[];
}

MenuSectionDefinition { id; title?; items: MenuItemDefinition[] }

MenuItemDefinition {
  id; title; path; icon?; badgeKey?; shortcut?; description?;
  requiredPermission?; featureFlag?; contextActions?;
}
~~~

Profile carries permissions, feature flags, language, mode/density preferences, personal theme, and
optional impersonation metadata. Tenant config carries branding, mode, density, language, fiscal year.

## 3. Query keys and request headers

Keys in `core/api/shell-queries.ts`:

- profile: tenant + role + language + impersonated user
- tenant: tenant
- modules: tenant + language
- notifications: tenant + language

The Axios interceptor in `core/utils/http-client.ts` adds:

- `Authorization: Bearer <token>` (from OIDC session storage)
- `Accept-Language`
- `X-Tenant-ID`
- `X-Impersonate-User`
- `X-Client: buzmag-shell`

Never move these into path params.

## 4. URL state and history

Schema (`core/utils/nav-model.ts`):

~~~ts
interface WorkspaceSearch {
  section?: string;
  tab?: string;
  q?: string;
  inspectId?: string;
  status?: string;
  period?: string;
}
~~~

`normalizeWorkspaceSearch` drops empty values and normalizes arrays.

| Change | History mode |
| :--- | :--- |
| menu, section, tab, filter, search | replace: true |
| open detail drawer / `inspectId` | push |
| module switch | replace: true |
| palette navigation | replace: true |

Pages get `search` and a local `updateSearch` helper. Preserve the existing pattern.

## 5. Store responsibilities

`useShellConfigStore`:

- status: idle/authenticating/loading/ready/error
- tenantId, language/languageOverride, role, impersonatedUserId
- user, tenant, modules
- mode/density and overrides
- hydrateFromBackend, setLanguage, setTenant, setDemoRole, setImpersonation,
  applyRemoteContext, setMode, setDensity, resolvePreferences, resetSession

`useNavigationMemoryStore`:

- activeModuleId, latestMobileModuleId, isSidebarCollapsed
- moduleMemoryMap: moduleId → { selectedSectionId, selectedMenuId, lastFullPath }
- recentModuleIds
- setActiveModule, setLatestMobileModule, rememberSelection, resetModuleMemory, toggleSidebar

`useNotificationStore`: items, badges, hydrate, pushNotification, setBadge, markRead, markAllRead.

`useUiStore`: command palette, notifications, mobile more sheet, shortcuts.

Persistence rules:

- localStorage persist only explicit preferences and sidebar collapse.
- navigation memory must reset on refresh.
- never store tokens or tenant data manually in localStorage.

## 6. Access control

Flow:

1. Permission rules arrive in profile.
2. `buildAbility` creates the CASL ability.
3. Nav uses `filterVisibleModules` / `filterVisibleItems` with permissions + flags.
4. Routes/pages use `AccessGuard` for defence in depth.
5. Inline actions use `<Can>` from `@casl/react`.

Mock roles:

- admin: manage all; flags admin_console, ai_copilot, po_workflow_v2
- controller: read all, update PO, approve Invoice/Leave, export Report; flags ai_copilot, po_workflow_v2
- viewer: read Dashboard, Invoice, Stock, Employee, Report, PurchaseOrder; no flags

Impersonation uses the viewer rule set and renders the amber banner. Keep it read-only.

## 7. Theme and density

Three tiers:

1. personal override
2. tenant palette
3. CSS defaults

`applyThemeAndDensityToDOM` sets:

- `.dark` + `color-scheme`
- root font size and `--radius`
- `--primary`, `--primary-foreground`, `--ring`, tenant CSS variables
- cleans stale tenant variables

Density: comfortable 16px/0.75rem, normal 14px/0.5rem, compact 12px/0.25rem.

Use semantic Tailwind tokens (`bg-card`, `border-border`, `text-muted-foreground`). No raw hex in components.

## 8. Navigation memory semantics

- `workspace-route.tsx` writes the current snapshot on every route/search change.
- `useShellNav.openModule` reads the remembered snapshot, validates the menu, and navigates.
- `openMenuItem` records the section/menu/full path and switches with replace.
- Reset memory from the nav context menu or `resetModuleMemory`.
- Hard refresh loses `moduleMemoryMap` but keeps sidebar collapse.

## 9. Drafts, SSE, cross-tab

Draft key:

~~~text
draft:<tenantId>:<userId>:<pathname>:<draftKey>
~~~

`useAutoDraftForm` restores once on mount, saves dirty values after 500ms, and supports discard/clear.
Clear immediately after a successful submit.

SSE:

- `useShellSSE` uses `@microsoft/fetch-event-source` when a real API is configured.
- Mock mode uses a demo ticker that calls the same notification store.
- One stream per tab; tenant header required.

Cross-tab:

- `setTenant` / `setImpersonation` broadcast `context-changed`.
- Sibling tabs apply the context and `queryClient.clear()`.

## 10. Data-driven widget/page seam

- `page-registry.tsx` maps `moduleId:menuId` → lazy page; fallback is the contract view.
- `module-widget-registry.tsx` maps registry keys → lazy widget; each is wrapped in a widget boundary.
- Backend never sends React code, only keys.

## 11. Canonical references

- `README.md`
- `docs/ARCHITECTURE.md`
- `src/core/api/contracts.ts`
- `src/core/utils/nav-model.ts`
- `src/core/store/use-shell-config-store.ts`
