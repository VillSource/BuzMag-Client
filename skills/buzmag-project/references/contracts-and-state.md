# BuzMag Contracts and State

Canonical shell contracts: `src/core/api/contracts.ts`.
Dev mock blueprint: `src/core/api/fixtures.ts` and `src/core/api/mock-backend.ts`.
OpenAPI codegen config: `kubb.config.ts` -> `src/core/api/generated/*`.

## 1. Bootstrap Sequence & Dual-Mode Data Flow

`src/main.tsx` imports i18n and CSS, then renders `App`.

1. `AppProviders`: `AppAuthProvider` -> `QueryProvider` -> `CrossTabSync` -> `AbilityProvider` -> `TooltipProvider` -> `AppToaster`.
2. `ShellBootstrap` (`src/app/bootstrap-loader.tsx`) waits for auth, saves deep link if unauthenticated (`saveReturnUrl`), and runs four parallel `useQueries`:
   - `userProfileQueryOptions` (`/api/user/profile`)
   - `tenantConfigQueryOptions` (`/api/tenant/config`)
   - `systemModulesQueryOptions` (`/api/system/modules`)
   - `notificationsQueryOptions` (`/api/notifications`)
3. `src/core/api/shell-queries.ts` switches on `RUNTIME_CONFIG.useMockApi` (`VITE_USE_MOCK_API !== 'false'`):
   - `true` (default in dev): returns `mockFetch*` from `mock-backend.ts` + `fixtures.ts`.
   - `false` (prod/live API): calls `httpClient.get(...)`.
4. On success: `hydrateFromBackend`, `hydrateNotifications`, `popReturnUrl`, `useThemeSync` applies DOM theme/density/lang, and `dismissSplash` removes `#app-splash-screen`.
5. Fatal initial errors show `BootstrapError`; subsequent context-switch refetches keep the shell mounted.

## 2. Shell Contracts (`src/core/api/contracts.ts`)

```ts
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
```

## 3. Query Keys, Kubb Isolation & Request Headers

Shell query keys (`src/core/api/shell-queries.ts`):
- `profile`: `['shell', 'profile', tenantId, role, language, impersonatedUserId ?? 'self']`
- `tenant`: `['shell', 'tenant', tenantId]`
- `modules`: `['shell', 'modules', tenantId, language]`
- `notifications`: `['shell', 'notifications', tenantId, language]`

Kubb-generated query keys (`src/core/api/generated/hooks/*`) only contain `[{ url }, params]` and **omit** tenant/language/user!
Therefore, module queries **must** wrap generated `*QueryOptions` with `scopedQueryOptions(scope, options)` (`src/modules/organization/hooks/use-org-query.ts`), prepending `{ tenantId, language, effectiveUserId }`. Invalidations match the URL segment inside the key (`useOrgInvalidate`).

`src/core/utils/http-client.ts` injects headers on every Axios and Kubb (`kubb-client.ts`) request:
- `Authorization: Bearer <token>` (OIDC sessionStorage)
- `Accept-Language`
- `X-Tenant-ID`
- `X-Impersonate-User`
- `X-Client: buzmag-shell`

## 4. URL State & History Policy

Schema (`src/core/utils/nav-model.ts`):

```ts
export interface WorkspaceSearch {
  section?: string;
  tab?: string;
  q?: string;
  inspectId?: string;
  status?: string;
  period?: string;
  legalEntityRefId?: string;
  orgUnitRefId?: string;
  group?: string;
  country?: string;
  functionType?: string;
  familyRefId?: string;
  jobGradeRefId?: string;
  module?: string;
  action?: string;
  channelId?: string;
  threadId?: string;
  panel?: string;
}
```

`normalizeWorkspaceSearch` drops empty strings and normalizes arrays to their first string value.

| Interaction | History Mode | Notes |
| :--- | :--- | :--- |
| Module switch / menu / section / tab / filter / `q` | `replace: true` | Keeps browser Back stack clean |
| Detail sheet / drawer (`inspectId`) | `replace: false` (push) | Browser Back closes the drawer |
| Cross-module action link (e.g., `?action=create`) | `navigate` + replace clear | Consumed on mount via `useEffect`, then stripped |

## 5. Store Responsibilities

| Store | Owns | Persistence |
| :--- | :--- | :--- |
| `useShellConfigStore` | auth status, `tenantId`, `language`, `demoRole`, `impersonatedUserId`, `user`, `tenant`, `modules`, `mode`, `density`, overrides | Preferences & `tenantId` (`buzmag.shell.prefs`) |
| `useNavigationMemoryStore` | `activeModuleId`, `latestMobileModuleId`, `isSidebarCollapsed`, `moduleMemoryMap`, `recentModuleIds` | `isSidebarCollapsed` only; map is RAM-only |
| `useNotificationStore` | notification list, unread counters, `badges` | RAM |
| `useUiStore` | command palette, notification drawer, mobile More sheet, shortcuts dialog | RAM |
| `useRealtimeStore` | global SignalR hub `connectionState`, `presenceByUserId` | RAM |
| `useChatStore` | `typingByChannel`, `readReceiptsByChannel`, `editingMessageId`, `mobileView`, section/archived prefs | `buzmag.chat.prefs` (prefs only) |
| `useOrganizationStore` | `activeScopeKey`, active section/feature, `featureBySection`, `searchByFeature`, `paginationByFeature` (`{ pageNumber, pageSize }`) | RAM |

Never write auth tokens or tenant business data directly to `localStorage`.

## 6. Access Control (CASL + Feature Flags)

1. `buildAbility(user.permissions)` builds CASL ability.
2. `filterVisibleModules` / `filterVisibleItems` pre-filter nav across rail, sidebar, dock, mobile sheet, and command palette.
3. `WorkspaceRoute` wraps every page in `<AccessGuard action={...} subject={...} featureFlag={...}>`.
4. Inline actions use `<Can I="create" a="LegalEntity">` from `@casl/react`.
5. Mock roles (`fixtures.ts`): `admin` (`manage all`, all flags), `controller` (`read all` + approvals/PO update + `ai_copilot`/`po_workflow_v2`), `viewer` (read-only subset, no flags). Impersonation forces `viewer` permissions and renders `ImpersonationBanner`.

## 7. Theme, Density & Resilience

- **Three-tier theme:** `personalTheme` -> `tenant.theme` -> `src/index.css` defaults. `applyThemeAndDensityToDOM` updates `.dark`, `color-scheme`, `--primary`, computed `--primary-foreground`, `--ring`, tenant `cssVars`, root `fontSize`, and `--radius`, while clearing stale CSS vars.
- **Density:** `comfortable` (`16px` / `0.75rem`), `normal` (`14px` / `0.5rem`), `compact` (`12px` / `0.25rem`). All Tailwind spacing scales proportionally via `rem`.
- **IndexedDB drafts:** `useAutoDraftForm` keys by `draft:<tenantId>:<userId>:<pathname>:<draftKey>`. `useOrgAutoDraft` isolates `<key>:create` and `<key>:edit:<refId>`, protects restored drafts from being overwritten by server hydration, flushes dirty forms on dialog close, and clears on submit.
- **Cross-tab & SSE:** `BroadcastChannel` broadcasts `context-changed` -> `queryClient.clear()` + re-hydration. `useShellSSE` uses `@microsoft/fetch-event-source` in live mode or demo ticker in mock mode.
