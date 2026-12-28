# BuzMag-Client Codebase & API Map

> Auto-generated deterministically by `pnpm ai:map` (`scripts/generate-ai-map.mjs`).
> Read this index first instead of crawling `src/`, `src/components/ui/`, or `src/api/generated/`.

## Core Entry Points & Provider Tree

- **Bootstrap**: `src/main.tsx` -> `src/App.tsx` (`QueryClientProvider` -> `ThemeProvider` -> `TooltipProvider` -> `Toaster` -> `AuthProvider` -> `AuthGate` -> `RealtimeProvider` -> `RouterProvider`)
- **API Client Wrapper**: `src/api/client.ts` (injects OIDC bearer token via `@/lib/auth` into Kubb client)
- **Generated (DO NOT EDIT)**: `src/routeTree.gen.ts`, `src/api/generated/**`, `src/components/ui/**`

## Routes (`src/routes/` — 68 files, keep thin)

- `src/routes/__root.tsx`
- `src/routes/$moduleId/$menuId.tsx`
- `src/routes/$moduleId/index.tsx`
- `src/routes/admin-console/currencies.tsx`
- `src/routes/admin-console/finance.tsx`
- `src/routes/admin-console/geography.tsx`
- `src/routes/admin-console/groups.tsx`
- `src/routes/admin-console/holiday-calendars.tsx`
- `src/routes/admin-console/roles.tsx`
- `src/routes/admin-console/sequences.tsx`
- `src/routes/admin-console/sessions.tsx`
- `src/routes/admin-console/time-zones.tsx`
- `src/routes/admin-console/uom.tsx`
- `src/routes/admin-console/users.tsx`
- `src/routes/approvals/awaiting.tsx`
- `src/routes/approvals/index.tsx`
- `src/routes/approvals/my-tasks.tsx`
- `src/routes/approvals/route.tsx`
- `src/routes/approvals/tasks/$taskId.tsx`
- `src/routes/chat/$conversationId.tsx`
- `src/routes/chat/index.tsx`
- `src/routes/chat/route.tsx`
- `src/routes/files/$view.tsx`
- `src/routes/files/index.tsx`
- `src/routes/files/route.tsx`
- `src/routes/index.tsx`
- `src/routes/notifications.tsx`
- `src/routes/organization/cost-centers/$refId.tsx`
- `src/routes/organization/cost-centers/index.tsx`
- `src/routes/organization/index.tsx`
- `src/routes/organization/job-architecture/$kind/$refId.tsx`
- `src/routes/organization/job-architecture/index.tsx`
- `src/routes/organization/job-families/$refId.tsx`
- `src/routes/organization/job-families/index.tsx`
- `src/routes/organization/job-grades/$refId.tsx`
- `src/routes/organization/job-grades/index.tsx`
- `src/routes/organization/jobs/$refId.tsx`
- `src/routes/organization/jobs/index.tsx`
- `src/routes/organization/legal-entities/$refId.tsx`
- `src/routes/organization/legal-entities/index.tsx`
- `src/routes/organization/positions/$refId.tsx`
- `src/routes/organization/positions/index.tsx`
- `src/routes/organization/reference-types/index.tsx`
- `src/routes/organization/route.tsx`
- `src/routes/organization/unit-types/$refId.tsx`
- `src/routes/organization/unit-types/index.tsx`
- `src/routes/organization/units/$refId.tsx`
- `src/routes/organization/units/index.tsx`
- `src/routes/people/index.tsx`
- `src/routes/people/leave-balances/index.tsx`
- `src/routes/people/leave-requests/index.tsx`
- `src/routes/people/leave-setup/index.tsx`
- `src/routes/people/persons/$refId.tsx`
- `src/routes/people/persons/index.tsx`
- `src/routes/people/roster/index.tsx`
- `src/routes/people/route.tsx`
- `src/routes/people/shifts-schedules/index.tsx`
- `src/routes/people/transactions/index.tsx`
- `src/routes/people/workers/$refId.tsx`
- `src/routes/people/workers/index.tsx`
- `src/routes/profile.tsx`
- `src/routes/workflows/definitions/$definitionId.tsx`
- `src/routes/workflows/definitions/index.tsx`
- `src/routes/workflows/index.tsx`
- `src/routes/workflows/labels/index.tsx`
- `src/routes/workflows/route.tsx`
- `src/routes/workflows/running/$instanceId.tsx`
- `src/routes/workflows/running/index.tsx`

## Feature Components (`src/components/<feature>/`)

- **`src/components/admin-console/`** (85): identity/group-add-members-tab, identity/group-form-modal, identity/group-members-panel, identity/groups-mobile-list, identity/groups-table, identity/groups-workspace, identity/role-form-modal, identity/role-permission-groups, identity/role-permissions-panel, identity/roles-table, identity/roles-workspace, identity/session-detail-panel, identity/session-device-icon, identity/session-revoke-all-modal, identity/sessions-mobile-list, identity/sessions-table, identity/sessions-toolbar, identity/sessions-workspace, identity/user-create-modal, identity/user-detail-panel, identity/user-detail-tabs, identity/users-mobile-list, identity/users-table, identity/users-toolbar, identity/users-workspace-sections, identity/users-workspace, master-data/currencies/currencies-tab, master-data/currencies/currencies-workspace, master-data/currencies/exchange-rate-bulk-modal, master-data/currencies/exchange-rate-form-modal, master-data/currencies/exchange-rates-tab, master-data/currencies/exchange-rates-views, master-data/finance/finance-workspace, master-data/finance/payment-method-form-modal, master-data/finance/payment-methods-tab, master-data/finance/payment-methods-views, master-data/finance/payment-term-form-modal, master-data/finance/payment-terms-tab, master-data/finance/payment-terms-views, master-data/finance/tax-code-form-modal, master-data/finance/tax-codes-tab, master-data/finance/tax-codes-views, master-data/geography/countries-tab, master-data/geography/geography-workspace, master-data/geography/languages-tab, master-data/geography/region-form-modal, master-data/geography/regions-tab, master-data/geography/regions-views, master-data/holiday-calendars/holiday-calendar-detail-pane, master-data/holiday-calendars/holiday-calendar-form-modal, master-data/holiday-calendars/holiday-calendar-list-pane, master-data/holiday-calendars/holiday-calendars-overlays, master-data/holiday-calendars/holiday-calendars-workspace, master-data/holiday-calendars/holiday-clone-year-modal, master-data/holiday-calendars/holiday-entry-form-modal, master-data/holiday-calendars/holiday-year-grid, master-data/sequences/document-types-tab, master-data/sequences/sequence-counter-section, master-data/sequences/sequence-rule-detail-panel, master-data/sequences/sequence-rule-fields, master-data/sequences/sequence-rule-form-modal, master-data/sequences/sequence-rules-tab, master-data/sequences/sequence-rules-views, master-data/sequences/sequences-workspace, master-data/shared/master-data-detail-grid, master-data/shared/master-data-list-viewport, master-data/shared/master-data-status-filter, master-data/shared/seed-defaults-button, master-data/time-zones/time-zones-views, master-data/time-zones/time-zones-workspace, master-data/uom/uom-conversion-form-modal, master-data/uom/uom-conversions-tab, master-data/uom/uom-conversions-views, master-data/uom/uom-form-modal, master-data/uom/uom-tab, master-data/uom/uom-views, master-data/uom/uom-workspace, routes/admin-route-pages, shared/admin-delete-dialog, shared/admin-list-states, shared/admin-page-header, shared/admin-pagination, shared/admin-responsive-modal, shared/admin-responsive-panel, shared/admin-search-bar
- **`src/components/approvals/`** (13): approval-action-confirm-modal, approval-detail-actions-bar, approval-document-snapshot-card, approval-list-states, approval-status-badges, approval-task-detail-page, approval-task-detail-sections, approval-tasks-mobile-list, approval-tasks-table, approval-tasks-viewport, awaiting-tasks-workspace, my-tasks-workspace, routes/approval-route-pages
- **`src/components/auth/`** (2): auth-gate, auth-provider
- **`src/components/brand/`** (2): brand-logo-styles, brand-logo
- **`src/components/chat/`** (39): chat-attachment-preview-modal, chat-channel-details-sheet, chat-channel-invite-box, chat-channel-lifecycle-actions, chat-channel-members-section, chat-composer-parts, chat-composer, chat-conversation-list-header, chat-conversation-list, chat-conversation-row, chat-create-channel-dialog, chat-discover-channels-dialog, chat-image-attachments, chat-mention-menu, chat-message-actions, chat-message-attachments, chat-message-bubble, chat-message-item, chat-message-parts, chat-message-reactions, chat-messages-viewport, chat-mobile-message-drawer, chat-new-dm-dialog, chat-new-dm-parts, chat-pinned-sheet, chat-presence-avatar, chat-reply-quote, chat-responsive-modal, chat-responsive-panel, chat-scroller-helpers, chat-search-dialog, chat-search-results, chat-thread-header, chat-thread-local-state, chat-thread-overlays, chat-thread-view, chat-workspace-states, containers/chat-workspace-container, routes/chat-route-pages
- **`src/components/files/`** (27): containers/files-workspace-container, file-delete-dialog, file-details-sections, file-details-sheet, file-item-actions-menu, file-mobile-actions-drawer, file-preview-dialog, file-preview-states, file-preview-viewport, file-thumbnail, file-type-visual, file-upload-controls, file-upload-dialog, file-upload-queue-item, files-drive-body, files-drive-pane, files-grid-view, files-list-view, files-mobile-card-list, files-mobile-header, files-resource-sidebar, files-skeletons, files-toolbar, files-workspace-states, pdf-preview-toolbar, pdf-preview-viewer, routes/files-route-pages
- **`src/components/kibo-ui/`** (4): calendar/calendar-context, calendar/calendar-controls, calendar/index, image-zoom/index
- **`src/components/organization/`** (79): configurations/org-config-workspaces, configurations/reference-types-panels, configurations/reference-types-tables, configurations/reference-types-workspace, cost-centers/cost-center-detail-content, cost-centers/cost-center-detail-page, cost-centers/cost-center-form-fields, cost-centers/cost-center-form-modal, cost-centers/cost-centers-overlays, cost-centers/cost-centers-table, cost-centers/cost-centers-workspace-parts, cost-centers/cost-centers-workspace, jobs/catalog-detail-frame, jobs/job-architecture-detail-page, jobs/job-architecture-workspace, jobs/job-catalog-detail-views, jobs/job-catalog-modals, jobs/job-families-tab, jobs/job-families-table, jobs/job-family-form-modal, jobs/job-form-modal, jobs/job-grade-form-modal, jobs/job-grades-tab, jobs/job-grades-table, jobs/job-inspect-panels, jobs/job-tabs-toolbars, jobs/jobs-tab, jobs/jobs-table, legal-entities/legal-entities-table, legal-entities/legal-entities-workspace-parts, legal-entities/legal-entities-workspace, legal-entities/legal-entity-detail-content, legal-entities/legal-entity-detail-page, legal-entities/legal-entity-detail-tabs, legal-entities/legal-entity-form-fields, legal-entities/legal-entity-form-modal, legal-entities/legal-entity-profile-tab, legal-entities/org-holiday-calendar-modal, legal-entities/tax-branch-form-fields, legal-entities/tax-branch-form-modal, positions/position-detail-content, positions/position-detail-page, positions/position-detail-tabs, positions/position-form-fields, positions/position-form-modal, positions/positions-directory-tab, positions/positions-overlays, positions/positions-table, positions/positions-vacancy-tab, positions/positions-vacancy-views, positions/positions-workspace-parts, positions/positions-workspace, routes/organization-route-pages, shared/org-context-provider, shared/org-detail-primitives, shared/org-list-primitives, shared/org-lookup-select, shared/org-page-header, shared/org-responsive-modal, shared/org-responsive-panel, shared/org-row-actions, shared/org-skeletons, units/org-unit-action-modals, units/org-unit-detail-content, units/org-unit-detail-page, units/org-unit-form-fields, units/org-unit-form-modal, units/org-unit-leadership-tab, units/org-units-hierarchy-content, units/org-units-hierarchy-overlays, units/org-units-hierarchy-panes, units/org-units-hierarchy-toolbar, units/org-units-table, units/org-units-tree-view, units/org-units-workspace, units/unit-type-form-modal, units/unit-types-parts, units/unit-types-tab, units/unit-types-table
- **`src/components/people/`** (72): leave/balances/leave-adjust-modal, leave/balances/leave-balance-cards, leave/balances/leave-balance-modals, leave/balances/leave-balances-workspace, leave/balances/leave-ledger-panel, leave/requests/leave-attachment-uploader, leave/requests/leave-preview-card, leave/requests/leave-request-action-modal, leave/requests/leave-request-composer-body, leave/requests/leave-request-composer-modal, leave/requests/leave-request-detail-panel, leave/requests/leave-requests-parts, leave/requests/leave-requests-workspace, leave/setup/leave-entitlement-rules-editor, leave/setup/leave-policies-tab, leave/setup/leave-policy-form-modal, leave/setup/leave-setup-workspace, leave/setup/leave-type-form-modal, leave/setup/leave-types-tab, leave/setup/leave-workflow-binding-modal, leave/setup/leave-workflow-bindings-tab, persons/person-bind-user-modal, persons/person-create-fields, persons/person-create-modal, persons/person-detail-content, persons/person-detail-page, persons/person-emergency-contact-modal, persons/person-profile-modals, persons/person-sensitive-modals, persons/person-sensitive-sections, persons/person-sensitive-tab, persons/person-workforce-tab, persons/persons-table, persons/persons-workspace-parts, persons/persons-workspace, routes/people-route-pages, shared/people-date-picker, shared/people-primitives, time-attendance/employee-assignment-modal, time-attendance/roster-bulk-publish-modal, time-attendance/roster-day-modal, time-attendance/roster-workspace, time-attendance/schedule-pattern-builder, time-attendance/schedule-template-form-modal, time-attendance/schedule-templates-tab, time-attendance/shift-form-modal, time-attendance/shifts-schedules-workspace, time-attendance/shifts-tab, time-attendance/team-roster-matrix-view, time-attendance/worker-monthly-calendar-grid, time-attendance/worker-schedule-calendar-view, transactions/transaction-detail-panel, transactions/transactions-table, transactions/transactions-workspace, workers/worker-costing-modals, workers/worker-costing-tab, workers/worker-detail-content, workers/worker-detail-page, workers/worker-end-cost-modal, workers/worker-hire-fields, workers/worker-hire-modal, workers/worker-leave-tab, workers/worker-lifecycle-modal, workers/worker-position-assign-modals, workers/worker-position-edit-modals, workers/worker-positions-tab, workers/worker-schedule-tab, workers/worker-terms-modal, workers/worker-transfer-primary-modal, workers/workers-table, workers/workers-workspace-parts, workers/workers-workspace
- **`src/components/profile/`** (11): containers/profile-workspace-container, profile-access-sections, profile-avatar-preview, profile-erp-sections, profile-nav, profile-public-section, profile-revoke-all-dialog, profile-section-header, profile-sessions-section, profile-settings-sidebar, routes/profile-route-page
- **`src/components/realtime/`** (2): app-realtime-bridge, realtime-provider
- **`src/components/shared/`** (11): date-picker, date-range-picker, holiday-calendar-select, labeled-select, master-data-flag, master-data-select, monaco-editor, option-select-list, option-select-trigger, option-select, time-zone-select
- **`src/components/shell/`** (24): action-command-dialog, action-command-results, all-modules-view, app-shell-overlays, app-splash-screen, containers/app-shell-container, desktop-mini-rail, desktop-notification-drawer, desktop-secondary-nav, desktop-top-action-bar, mobile-bottom-dock, mobile-profile-drawer, mobile-profile-sections, mobile-section-tabs, mobile-top-action-bar, module-grid-card, notification-list-view, route-loading-bar, routes/shell-route-pages, shell-chrome-context, shell-chrome-provider, top-action-bar, workspace-loading-view, workspace-placeholder
- **`src/components/workflows/`** (84): canvas/elsa-activity-node, canvas/elsa-activity-ports, canvas/elsa-deletable-edge, canvas/elsa-inspect-node-parts, canvas/elsa-sequence-step-node, canvas/elsa-state-node, canvas/workflow-flow-canvas-helpers, canvas/workflow-flow-canvas, canvas/workflow-flow-toolbar, canvas/workflow-inspect-overlays, definitions/definition-create-modal, definitions/definition-preview-panel, definitions/definition-preview-sections, definitions/definitions-mobile-list, definitions/definitions-table, definitions/definitions-toolbar, definitions/definitions-workspace-parts, definitions/definitions-workspace, labels/label-form-modal, labels/labels-workspace, routes/workflow-route-pages, running/instance-data-primitives, running/instance-data-view, running/instance-desktop-body, running/instance-execution-story, running/instance-execution-top-bar, running/instance-execution-workspace, running/instance-friendly-inspector, running/instance-journal-timeline, running/instance-linear-journey-view, running/instance-live-idle-dialog, running/instance-mobile-overlays, running/instance-node-execution-panel, running/instance-preview-panel, running/instance-properties-tab, running/instance-run-overview, running/instance-status-journey-bar, running/instance-transition-panel, running/instance-transition-telemetry, running/instances-mobile-list, running/instances-table, running/instances-toolbar, running/instances-workspace-parts, running/instances-workspace, shared/workflow-list-primitives, shared/workflow-responsive-modal, shared/workflow-responsive-panel, shared/workflow-skeletons, shared/workflow-status-badges, studio/studio-activity-picker-modal, studio/studio-activity-slot-picker, studio/studio-auto-save-badge, studio/studio-binding-picker, studio/studio-code-input-control, studio/studio-dictionary-control, studio/studio-fork-branches-field, studio/studio-input-controls, studio/studio-input-field, studio/studio-input-value-body, studio/studio-inspector-panel, studio/studio-inspector-tabs, studio/studio-js-expression-editor, studio/studio-mobile-bottom-bar, studio/studio-multi-chip-control, studio/studio-node-inspector-tabs, studio/studio-node-inspector, studio/studio-node-subflows-card, studio/studio-slot-outputs-section, studio/studio-state-inspector, studio/studio-state-outbound-section, studio/studio-storage-driver-select, studio/studio-subflow-breadcrumb, studio/studio-switch-cases-field, studio/studio-toolbox-panel, studio/studio-top-bar, studio/studio-transition-inspector, studio/studio-ui-hint-controls, studio/studio-workflow-io-tab, studio/studio-workflow-json-tab, studio/studio-workflow-settings-tabs, studio/studio-workflow-variables-tab, studio/workflow-run-test-modal, studio/workflow-run-test-success, studio/workflow-studio-workspace

## Custom Hooks (`src/hooks/` — 98 files)

`use-app-shell`, `use-approval-mutations`, `use-approval-queries`, `use-approval-scope`, `use-chat-attachment-download`, `use-chat-attachments`, `use-chat-channel-mutations`, `use-chat-infinite-history`, `use-chat-mention-autocomplete`, `use-chat-message-mutations`, `use-chat-mutations`, `use-chat-older-reply-discovery`, `use-chat-queries`, `use-chat-realtime-sync`, `use-chat-thread-messages`, `use-chat-users`, `use-chat-workspace`, `use-chat-workspace-actions`, `use-chat-workspace-switch`, `use-debounced-value`, `use-element-visibility`, `use-file-thumbnail`, `use-file-upload-queue`, `use-files-actions`, `use-files-queries`, `use-files-workspace`, `use-files-workspace-state`, `use-flow-wheel-gestures`, `use-highlighted-code`, `use-identity-groups`, `use-identity-roles`, `use-identity-sessions`, `use-identity-users`, `use-idle-live-pause`, `use-leave-options`, `use-loading-progress`, `use-master-data-currencies`, `use-master-data-finance`, `use-master-data-geography`, `use-master-data-holiday-calendars`, `use-master-data-options`, `use-master-data-payments`, `use-master-data-seed`, `use-master-data-sequences`, `use-master-data-time-zones`, `use-master-data-uom`, `use-mobile`, `use-mobile-back-gesture`, `use-mobile-message-gestures`, `use-notifications-queries`, `use-org-cost-centers`, `use-org-holiday-calendar`, `use-org-job-catalogs`, `use-org-jobs`, `use-org-legal-entities`, `use-org-lookups`, `use-org-positions`, `use-org-unit-types`, `use-org-units`, `use-org-units-hierarchy`, `use-people-assignments-costing`, `use-people-leave-balances`, `use-people-leave-requests`, `use-people-leave-setup`, `use-people-lookups`, `use-people-persons`, `use-people-reporting`, `use-people-roster`, `use-people-schedules`, `use-people-sensitive`, `use-people-shifts`, `use-people-transactions`, `use-people-workers`, `use-profile-mutations`, `use-profile-queries`, `use-shell-navigation`, `use-shell-queries`, `use-studio-serialization-actions`, `use-tenant-logo-query`, `use-time-attendance-options`, `use-workflow-auto-save`, `use-workflow-catalog`, `use-workflow-definition-mutations`, `use-workflow-definitions`, `use-workflow-elk-layout`, `use-workflow-instance-mutations`, `use-workflow-instance-subflow`, `use-workflow-instances`, `use-workflow-js-intellisense`, `use-workflow-labels`, `use-workflow-studio`, `use-workflow-studio-graph`, `use-workflow-studio-graph-crud`, `use-workflow-studio-history`, `use-workflow-studio-kind-actions`, `use-workflow-studio-state-actions`, `use-workflow-studio-state-node-crud`, `use-workflow-subflow`

## Domain Libraries (`src/lib/`)

- **Root utilities**: app-shell-helpers, highlighter, icon-registry, iso-calendar-date, monaco-setup, safe-url, shell-utils, utils, validation-message
- **`src/lib/approvals/`** (4): approval-api-parsers, approval-query-keys, approval-snapshot-parsers, approval-types
- **`src/lib/auth/`** (7): auth-context, index, oidc-config, oidc-helpers, oidc-session-events, oidc-session-runner, use-oidc-session
- **`src/lib/chat/`** (11): chat-api-parsers, chat-cache-updaters, chat-channel-cache-updaters, chat-channel-parsers, chat-formatters, chat-image-compression, chat-mentions, chat-message-parsers, chat-thread-grouping, chat-thread-merge, chat-types
- **`src/lib/files/`** (6): file-api-parsers, file-categories, file-upload-transport, file-view-helpers, thumbnail-downscaler, thumbnail-load-queue
- **`src/lib/identity/`** (3): identity-api-parsers, identity-helpers, session-api-parsers
- **`src/lib/master-data/`** (4): flag-codes, holiday-calendar-helpers, master-data-options-config, master-data-parsers
- **`src/lib/notifications/`** (1): notification-api-parsers
- **`src/lib/organization/`** (3): org-api-parsers, org-legal-entity-context, org-tree-helpers
- **`src/lib/people/`** (5): leave-helpers, people-api-parsers, people-enum-fallbacks, roster-calendar-features, time-attendance-helpers
- **`src/lib/profile/`** (3): profile-mock-data, profile-parsers, profile-types
- **`src/lib/realtime/`** (10): app-hub-events, index, presence-store, realtime-config, realtime-context, realtime-hub-client, realtime-store, realtime-types, use-app-hub, use-typing-indicator
- **`src/lib/workflows/`** (35): elsa-api-parsers, elsa-canvas-edges, elsa-edge-routing, elsa-elk-graph-builder, elsa-elk-layout, elsa-execution-helpers, elsa-execution-inference, elsa-execution-sm-inference, elsa-execution-story, elsa-execution-summary, elsa-expression-codec, elsa-flowchart-codec, elsa-flowchart-helpers, elsa-flowchart-serializer, elsa-inspect-styles, elsa-instance-data-helpers, elsa-instance-parsers, elsa-js-typings, elsa-layout-helpers, elsa-multi-kind, elsa-options-parser, elsa-port-resolver, elsa-request-helpers, elsa-sequence-helpers, elsa-statemachine-codec, elsa-statemachine-serializer, elsa-subworkflow, elsa-subworkflow-locate, elsa-subworkflow-sm, elsa-ui-hints, elsa-ui-value-codec, workflow-id-factory, workflow-inspect-types, workflow-multi-kind-types, workflow-types

## Adapters (`src/adapters/` — 16 files)

`chat-adapter`, `chat-mock-data`, `delay`, `file-owner-type-adapter`, `index`, `shell-adapter`, `shell-admin-console-module`, `shell-approvals-module`, `shell-mock-more-modules`, `shell-mock-notifications`, `shell-mock-primary-modules`, `shell-organization-module`, `shell-people-module`, `shell-workflows-module`, `tenant-logo-adapter`, `types`

## UI Primitives (`src/components/ui/` — 63 files, DO NOT EDIT)

`accordion`, `alert`, `alert-dialog`, `aspect-ratio`, `attachment`, `avatar`, `badge`, `breadcrumb`, `bubble`, `button`, `button-group`, `calendar`, `card`, `carousel`, `chart`, `checkbox`, `code-block`, `collapsible`, `combobox`, `command`, `context-menu`, `dialog`, `direction`, `drawer`, `dropdown-menu`, `empty`, `field`, `hover-card`, `input`, `input-group`, `input-otp`, `item`, `kbd`, `label`, `marker`, `menubar`, `message`, `message-scroller`, `native-select`, `navigation-menu`, `pagination`, `popover`, `progress`, `questionnaire`, `radio-group`, `resizable`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `toast`, `toggle`, `toggle-group`, `tooltip`, `trace`

## Kubb Generated API Tag Groups (`src/api/generated/` — 25 tags, DO NOT EDIT)

- **Import pattern**: Hooks `@/api/generated/hooks/<tag>`, Fetch clients `@/api/generated/clients/<tag>`, Types `@/api/generated/types/...`, Zod `@/api/generated/zod/...`
- **Tags**: `aiModelConfigs`, `assistants`, `audits`, `billing`, `catalog`, `chat`, `elsa`, `files`, `health`, `identity`, `leave`, `masterData`, `notifications`, `oidc`, `oidcApplications`, `organizations`, `people`, `playGround`, `SSE`, `tenants`, `tickets`, `timeAttendance`, `villsourceBuzMagApi`, `webhooks`, `workflows`
