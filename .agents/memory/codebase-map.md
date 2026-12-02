# BuzMag-Client Codebase & API Map

> Auto-generated deterministically by `pnpm ai:map` (`scripts/generate-ai-map.mjs`).
> Read this index first instead of crawling `src/`, `src/components/ui/`, or `src/api/generated/`.

## Core Entry Points & Provider Tree
- **Bootstrap**: `src/main.tsx` -> `src/App.tsx` (`QueryClientProvider` -> `ThemeProvider` -> `TooltipProvider` -> `Toaster` -> `AuthProvider` -> `AuthGate` -> `RealtimeProvider` -> `RouterProvider`)
- **API Client Wrapper**: `src/api/client.ts` (injects OIDC bearer token via `@/lib/auth` into Kubb client)
- **Generated (DO NOT EDIT)**: `src/routeTree.gen.ts`, `src/api/generated/**`, `src/components/ui/**`

## Routes (`src/routes/` — 15 files, keep thin)
- `src/routes/__root.tsx`
- `src/routes/$moduleId/$menuId.tsx`
- `src/routes/$moduleId/index.tsx`
- `src/routes/admin-console/groups.tsx`
- `src/routes/admin-console/roles.tsx`
- `src/routes/admin-console/sessions.tsx`
- `src/routes/admin-console/users.tsx`
- `src/routes/chat/$conversationId.tsx`
- `src/routes/chat/index.tsx`
- `src/routes/chat/route.tsx`
- `src/routes/files/$view.tsx`
- `src/routes/files/index.tsx`
- `src/routes/files/route.tsx`
- `src/routes/index.tsx`
- `src/routes/notifications.tsx`

## Feature Components (`src/components/<feature>/`)
- **`src/components/auth/`** (2): auth-gate, auth-provider
- **`src/components/brand/`** (2): brand-logo-styles, brand-logo
- **`src/components/chat/`** (38): chat-attachment-preview-modal, chat-channel-details-sheet, chat-channel-invite-box, chat-channel-lifecycle-actions, chat-channel-members-section, chat-composer-parts, chat-composer, chat-conversation-list-header, chat-conversation-list, chat-conversation-row, chat-create-channel-dialog, chat-discover-channels-dialog, chat-mention-menu, chat-message-actions, chat-message-attachments, chat-message-bubble, chat-message-item, chat-message-parts, chat-message-reactions, chat-messages-viewport, chat-mobile-message-drawer, chat-new-dm-dialog, chat-new-dm-parts, chat-pinned-sheet, chat-presence-avatar, chat-reply-quote, chat-responsive-modal, chat-responsive-panel, chat-scroller-helpers, chat-search-dialog, chat-search-results, chat-thread-header, chat-thread-local-state, chat-thread-overlays, chat-thread-view, chat-workspace-states, containers/chat-workspace-container, routes/chat-route-pages
- **`src/components/files/`** (23): containers/files-workspace-container, file-delete-dialog, file-details-sections, file-details-sheet, file-item-actions-menu, file-mobile-actions-drawer, file-preview-dialog, file-preview-viewport, file-thumbnail, file-type-visual, file-upload-controls, file-upload-dialog, file-upload-queue-item, files-drive-body, files-drive-pane, files-grid-view, files-list-view, files-mobile-card-list, files-mobile-header, files-resource-sidebar, files-toolbar, files-workspace-states, routes/files-route-pages
- **`src/components/identity/`** (34): group-add-members-tab, group-form-modal, group-members-panel, groups-mobile-list, groups-table, groups-workspace, identity-delete-dialog, identity-list-states, identity-page-header, identity-pagination, identity-responsive-modal, identity-responsive-panel, identity-search-bar, role-form-modal, role-permission-groups, role-permissions-panel, roles-table, roles-workspace, routes/identity-route-pages, session-detail-panel, session-device-icon, session-revoke-all-modal, sessions-mobile-list, sessions-table, sessions-toolbar, sessions-workspace, user-create-modal, user-detail-panel, user-detail-tabs, users-mobile-list, users-table, users-toolbar, users-workspace-sections, users-workspace
- **`src/components/realtime/`** (2): app-realtime-bridge, realtime-provider
- **`src/components/shell/`** (25): action-command-dialog, action-command-results, all-modules-view, app-shell-overlays, app-splash-screen, containers/app-shell-container, desktop-mini-rail, desktop-notification-drawer, desktop-secondary-nav, desktop-top-action-bar, mobile-bottom-dock, mobile-profile-drawer, mobile-profile-sections, mobile-section-tabs, mobile-top-action-bar, module-grid-card, notification-list-view, page-transition, route-loading-bar, routes/shell-route-pages, shell-chrome-context, shell-chrome-provider, top-action-bar, workspace-loading-view, workspace-placeholder

## Custom Hooks (`src/hooks/` — 36 files)
`use-app-shell`, `use-chat-attachment-download`, `use-chat-attachments`, `use-chat-channel-mutations`, `use-chat-infinite-history`, `use-chat-mention-autocomplete`, `use-chat-message-mutations`, `use-chat-mutations`, `use-chat-older-reply-discovery`, `use-chat-queries`, `use-chat-realtime-sync`, `use-chat-thread-messages`, `use-chat-users`, `use-chat-workspace`, `use-chat-workspace-actions`, `use-debounced-value`, `use-element-visibility`, `use-file-thumbnail`, `use-file-upload-queue`, `use-files-actions`, `use-files-queries`, `use-files-workspace`, `use-files-workspace-state`, `use-highlighted-code`, `use-identity-groups`, `use-identity-roles`, `use-identity-sessions`, `use-identity-users`, `use-loading-progress`, `use-mobile`, `use-mobile-back-gesture`, `use-mobile-message-gestures`, `use-notifications-queries`, `use-shell-navigation`, `use-shell-queries`, `use-tenant-logo-query`

## Domain Libraries (`src/lib/`)
- **Root utilities**: app-shell-helpers, highlighter, icon-registry, shell-utils, utils
- **`src/lib/auth/`** (7): auth-context, index, oidc-config, oidc-helpers, oidc-session-events, oidc-session-runner, use-oidc-session
- **`src/lib/chat/`** (10): chat-api-parsers, chat-cache-updaters, chat-channel-cache-updaters, chat-channel-parsers, chat-formatters, chat-mentions, chat-message-parsers, chat-thread-grouping, chat-thread-merge, chat-types
- **`src/lib/files/`** (6): file-api-parsers, file-categories, file-upload-transport, file-view-helpers, thumbnail-downscaler, thumbnail-load-queue
- **`src/lib/identity/`** (3): identity-api-parsers, identity-helpers, session-api-parsers
- **`src/lib/notifications/`** (1): notification-api-parsers
- **`src/lib/realtime/`** (10): app-hub-events, index, presence-store, realtime-config, realtime-context, realtime-hub-client, realtime-store, realtime-types, use-app-hub, use-typing-indicator

## Adapters (`src/adapters/` — 11 files)
`chat-adapter`, `chat-mock-data`, `delay`, `file-owner-type-adapter`, `index`, `shell-adapter`, `shell-mock-more-modules`, `shell-mock-notifications`, `shell-mock-primary-modules`, `tenant-logo-adapter`, `types`

## UI Primitives (`src/components/ui/` — 63 files, DO NOT EDIT)
`accordion`, `alert`, `alert-dialog`, `aspect-ratio`, `attachment`, `avatar`, `badge`, `breadcrumb`, `bubble`, `button`, `button-group`, `calendar`, `card`, `carousel`, `chart`, `checkbox`, `code-block`, `collapsible`, `combobox`, `command`, `context-menu`, `dialog`, `direction`, `drawer`, `dropdown-menu`, `empty`, `field`, `hover-card`, `input`, `input-group`, `input-otp`, `item`, `kbd`, `label`, `marker`, `menubar`, `message`, `message-scroller`, `native-select`, `navigation-menu`, `pagination`, `popover`, `progress`, `questionnaire`, `radio-group`, `resizable`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `toast`, `toggle`, `toggle-group`, `tooltip`, `trace`

## Kubb Generated API Tag Groups (`src/api/generated/` — 34 tags, DO NOT EDIT)
- **Import pattern**: Hooks `@/api/generated/hooks/<tag>`, Fetch clients `@/api/generated/clients/<tag>`, Types `@/api/generated/types/...`, Zod `@/api/generated/zod/...`
- **Tags**: `aiModelConfigs`, `assistants`, `audits`, `billing`, `catalog`, `chat`, `contracts`, `costCenters`, `documentTypes`, `elsa`, `employees`, `employments`, `files`, `health`, `identity`, `jobFamilies`, `jobGrades`, `jobs`, `legalEntities`, `notifications`, `oidc`, `oidcApplications`, `organizationEnumOption`, `organizationLookupOption`, `organizationUnits`, `organizationUnitTypes`, `playGround`, `positionDelegations`, `positions`, `SSE`, `tenants`, `tickets`, `villsourceBuzMagApi`, `webhooks`
