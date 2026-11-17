# BuzMag Repository Map

Purpose: locate the right file quickly. Do not read every file in a folder.

## Root

| Path | Role |
| :--- | :--- |
| `index.html` | HTML splash screen, root mount, favicon |
| `vite.config.ts` | React + Tailwind plugins, `@` alias, watcher ignores, native config loader |
| `tsconfig.json` | strict TS, `@/*` paths, no emit |
| `src/main.tsx` | i18n import, CSS import, React root |
| `src/index.css` | Tailwind v4 import, design tokens, light/dark variables, density radius |
| `README.md` | setup, features, env |
| `docs/ARCHITECTURE.md` | architecture rationale and verification log |
| `AGENTS.md` | always-on OpenAI Codex/agent instructions |
| `CLAUDE.md` | Claude Code pointer to AGENTS + project skill |
| `skills/buzmag-project/DIGEST.md` | fast path: condensed operational context |
| `skills/buzmag-project/` | canonical portable skill (visible to Obsidian) |
| `.agents/skills/buzmag-project/` | Agent Skills discovery adapter (hidden) |
| `.claude/skills/buzmag-project/` | Claude Code adapter (hidden) |

## src/app

| Path | Responsibility |
| :--- | :--- |
| `App.tsx` | providers → bootstrap → runtime → router |
| `bootstrap-loader.tsx` | auth gate, four parallel queries, hydration, splash dismissal, fatal error UI |
| `shell-runtime.tsx` | theme sync + SSE + document title |
| `sign-in-screen.tsx` | OIDC/demo sign-in surface |
| `providers/auth-provider.tsx` | mock session or OIDC bridge; exposes `useShellAuth` |
| `providers/query-provider.tsx` | QueryClient defaults |
| `providers/ability-provider.tsx` | CASL ability from profile rules |
| `providers/app-providers.tsx` | provider composition, tooltip provider, Toaster, cross-tab sync |

## src/core

### API and contracts

| Path | Responsibility |
| :--- | :--- |
| `api/contracts.ts` | canonical TypeScript shapes for profile, tenant, modules, menus, notifications |
| `api/fixtures.ts` | localized module/menu blueprint, tenants, roles, impersonation personas, notifications |
| `api/mock-backend.ts` | latency + mock responses |
| `api/shell-queries.ts` | mock/HTTP switch, tenant-scoped query keys and options |
| `utils/http-client.ts` | Axios instance; injects Bearer, Accept-Language, X-Tenant-ID, X-Impersonate-User |

### Stores

| Store | Holds | Persistence |
| :--- | :--- | :--- |
| `store/use-shell-config-store.ts` | status, user, tenant, modules, language, role, impersonation, mode, density, overrides | overrides + tenantId only |
| `store/use-navigation-memory-store.ts` | active module, latest mobile module, sidebar collapse, per-module snapshots, recents | sidebar only |
| `store/use-notification-store.ts` | notifications, badges | RAM |
| `store/use-ui-store.ts` | command palette, notification drawer, mobile sheet, shortcuts | RAM |

### Shell components

| Path | Zone |
| :--- | :--- |
| `components/shell/app-shell.tsx` | composition, skip link, fetch indicator, content boundary |
| `components/shell/impersonation-banner.tsx` | zone 0 |
| `components/shell/shell-logo.tsx` | mark/wordmark |
| `components/shell/module-icon.tsx` | Lucide name → icon map |
| `components/shell/desktop/mini-rail.tsx` | zone 1/2/5 desktop |
| `components/shell/desktop/top-bar.tsx` | zone 4 desktop |
| `components/shell/desktop/secondary-sidebar.tsx` | zone 3/6 desktop |
| `components/shell/mobile/mobile-top-bar.tsx` | zone 4 mobile |
| `components/shell/mobile/mobile-section-tabs.tsx` | zone 3 mobile |
| `components/shell/mobile/mobile-floating-dock.tsx` | zone 2 mobile |
| `components/shell/mobile/mobile-more-sheet.tsx` | zone 6 mobile |
| `components/shell/command-palette.tsx` | Cmd/Ctrl+K navigation, workspace, roles, actions |
| `components/shell/notification-drawer.tsx` | notification sheet |
| `components/shell/profile-menu.tsx` | tenant, role, impersonation, theme, density, language, sign-out |
| `components/shell/nav-context-menu.tsx` | right-click open/copy/reset/pin |
| `components/shell/contract-view-page.tsx` | fallback view for unregistered menus |
| `registries/module-widget-registry.tsx` | lazy widget slot + boundary + registry |

### Guards, UI kit, hooks, registries, utils

| Path | Responsibility |
| :--- | :--- |
| `components/guards/access-guard.tsx` | CASL + feature-flag guard; AccessDenied UI |
| `components/guards/error-boundaries.tsx` | content/widget/command/notification boundaries |
| `components/ui/*` | shadcn-style primitives, page kit, command, sheet, tabs, etc. |
| `hooks/use-active-workspace.ts` | current module/menu/section/search read model |
| `hooks/use-shell-nav.ts` | navigation, module restore, deep links |
| `hooks/use-shell-shortcuts.ts` | mod+k, mod+b, alt+digits, ? |
| `hooks/use-auto-draft-form.ts` | IndexedDB draft lifecycle |
| `hooks/use-shell-sse.ts` | real SSE or demo ticker |
| `hooks/use-cross-tab-sync.tsx` | BroadcastChannel → store + query clear |
| `hooks/use-theme-sync.ts` | DOM theme/density/language sync |
| `registries/page-registry.tsx` | module:menu → lazy page, fallback |
| `registries/module-widget-registry.tsx` | registry key → lazy widget |
| `utils/permissions.ts` | CASL build/filter helpers |
| `utils/nav-model.ts` | path/search parsing, active lookups, href building |
| `utils/theme-density-engine.ts` | three-tier theme + density |
| `utils/i18n.ts` | en/th resources |
| `utils/format.ts` | currency/date/relative time/initials |
| `utils/chart-geometry.ts` | sparkline/area path math |
| `utils/splash.ts` | splash status/dismiss bridge |
| `utils/auth-return-url.ts` | sessionStorage deep-link `returnUrl` save/pop/sanitize across auth |

## src/routes

| Path | Responsibility |
| :--- | :--- |
| `router.tsx` | root/index/module/workspace routes, landing resolution, redirects |
| `workspace-route.tsx` | access guard, page resolution, memory sync, page skeleton |
| `route-not-found.tsx` | router-level fallback |

Route shapes:

- `/` → first authorized module/menu
- `/$moduleId` → remembered or first visible menu
- `/$moduleId/$menuId?section=&tab=&q=&inspectId=` → workspace view

## src/modules

| Module | Page | Widget |
| :--- | :--- | :--- |
| `dashboard` | `pages/dashboard-page.tsx` | none |
| `accounting` | `pages/invoices-page.tsx` | `widgets/accounting-period-widget.tsx` |
| `inventory` | `pages/stock-page.tsx` | `widgets/warehouse-capacity-widget.tsx` |
| `hrm` | `pages/employees-page.tsx` | `widgets/pending-leaves-widget.tsx` |
| `sales` | `pages/pipeline-page.tsx` | `widgets/pipeline-velocity-widget.tsx` |

Registry keys:

- `dashboard:overview`
- `sales:pipeline`
- `accounting:invoices`
- `inventory:stock`
- `hrm:employees`
- Widgets: `accounting-period-status`, `warehouse-capacity`, `hrm-pending-leaves`, `sales-pipeline-velocity`

## Change impact matrix

| If you change... | Also update / check |
| :--- | :--- |
| Module tree, menu title/path/icon/badge | `core/api/fixtures.ts` (or backend contract); palette and nav auto-consume |
| New menu that needs a real page | module page + `core/registries/page-registry.tsx` |
| New widget registry key | module widget + `core/registries/module-widget-registry.tsx` |
| URL parameter | `WorkspaceSearch` in `nav-model.ts`, normalize function, page updateSearch, docs |
| Permission or flag | contract item/module, CASL rules in fixtures, guard usage, role tests |
| Theme token/palette | `src/index.css`, `theme-density-engine.ts`, tenant fixture |
| Shell zone | `app-shell.tsx` and both responsive twins |
| Query/bootstrap behavior | `shell-queries.ts`, `bootstrap-loader.tsx`, store hydration |
| Navigation memory | nav store, rail/sidebar/dock, `use-shell-nav.ts`, `workspace-route.tsx` |

## Import rules

- `src/app/*` may import `core and routes`.
- `src/core/*` must not import `src/modules/*`; registries are the composition seam.
- `src/modules/*` may import `@/core/*` only; never another module.
- `src/routes/*` may import app/core; route-level page resolution goes through the registry.
