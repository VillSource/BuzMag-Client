# BuzMag Workspace

BuzMag is a production-shaped **modular ERP app shell** built as a pure client-side SPA.
It pairs a VS Code / YouTube inspired desktop workspace with a Material Design 3 mobile
experience, and renders **every module, menu, permission and brand token from backend
contracts** — nothing about the navigation is hardcoded in the shell.

> Stack: **Vite + React 19 + TypeScript + TanStack Router + TanStack Query + Zustand + Tailwind CSS v4 + shadcn/ui primitives + CASL + i18next**

## Quick start

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # typecheck + production bundle
npm run preview      # serve the built bundle on :4173
```

The app ships with a data-driven mock backend so it runs with **no API and no identity
provider**. Sign in is simulated; switch tenants, roles, themes and density from the profile
menu (bottom of the Mini Rail on desktop, avatar on mobile).

### Environment

Copy `.env.example` to `.env` and override as needed:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_USE_MOCK_API` | `true` | Set to `false` to call `/api/user/profile`, `/api/tenant/config`, `/api/system/modules` and `/api/notifications` on `VITE_API_BASE_URL`. |
| `VITE_API_BASE_URL` | empty | API origin used by the Axios client. |
| `VITE_AUTH_MODE` | `mock` | `oidc` enables `react-oidc-context` PKCE with sessionStorage + silent renew. |
| `VITE_OIDC_AUTHORITY` / `VITE_OIDC_CLIENT_ID` / `VITE_OIDC_SCOPE` | empty | OIDC configuration (required when `VITE_AUTH_MODE=oidc`). |
| `VITE_ENABLE_DEMO_STREAM` | `true` | Demo SSE ticker for badges/notifications while the mock API is active. |

> `vite --configLoader native` is used because the workspace config imports TypeScript and
> the Tailwind v4 native plugin; this avoids an extra config bundling step.

## What is implemented

### 7-zone adaptive shell
- **Impersonation banner** — amber, always visible while a delegated identity is active.
- **Desktop Mini Rail** (`w-16`) — gradient brand rail, primary modules, pinned modules, a
  `More` popover, active indicators, tooltips with shortcuts, and the profile menu pinned
  to the bottom. The logo row is exactly `h-14`, matching the top bar.
- **Desktop secondary sidebar** (`w-60`) — collapsible sectioned navigation (`⌘/Ctrl+B`),
  per-item badge counters, right-click context menus, a lazy module widget slot and a
  collapse footer.
- **Desktop top bar** — 2-level breadcrumb, centered `⌘K` command search, theme toggle,
  notification bell with unread count.
- **Mobile top bar** — 2-line section selector (bold section over muted module), search,
  bell, app logo and profile avatar.
- **Mobile section tabs** — horizontally scrollable tabs for the active section with
  URL-backed selection.
- **MD3 floating dock** — solid tonal pill with 4 primary modules + latest non-primary
  module + `All` drawer trigger, safe-area aware, with an icon+label navigation pattern.
- **Mobile More sheet** — pinned/more/all modules plus the active module widget.

### Data-driven shell engine
- `/api/user/profile`, `/api/tenant/config` and `/api/system/modules` are fetched in
  parallel during bootstrap with `useQueries`.
- The module tree (`primary` / `pinned` / `more`, sections, items, shortcuts, badges,
  widget keys, feature flags and permissions) is consumed as data.
- Bootstrapping hydrates Zustand, applies the 3-tier theme + density to `<html>`, switches
  i18n, initialises CASL and fades out the HTML splash screen.

### URL & history policy
- Clean URLs: `/accounting/invoices?tab=overdue` — **no tenant or locale in the path**.
  Tenant, language, bearer token and impersonation travel only as request headers.
- View switches (sections, tabs, filters) use `replace: true`; drill-down drawers use
  `push` so the browser back button closes them naturally.
- Search state: `section`, `tab`, `q`, `inspectId`, `status`, `period`.

### Navigation memory
`useNavigationMemoryStore` remembers the last section, menu and full path per module in
RAM. Switching modules restores that state; a full browser refresh resets it (only the
sidebar collapse preference is persisted).

### Theme & density
- 3-tier precedence: personal override → tenant brand → system default.
- Density scales the root font size and `--radius`:
  `comfortable` 16px / 0.75rem, `normal` 14px / 0.5rem, `compact` 12px / 0.25rem.
- Tenant switching re-themes the shell instantly (see `Sahara Logistics` — dark + compact +
  amber).

### Enterprise hardening
- **CASL** abilities from backend rules; nav items are pre-filtered and `<AccessGuard>`
  provides defence in depth. `<Can>` is used for inline actions (invoice approval, leave).
- **Feature flags** gate modules and menu items (e.g. `admin_console`, `ai_copilot`).
- **Error boundaries** isolate the content outlet, module widgets, command palette and
  notification drawer.
- **IndexedDB auto-drafts** (`useAutoDraftForm`) protect the new-invoice form with
  tenant/user/route-scoped keys, restore on reopening and clear on save.
- **Cross-tab sync** via `BroadcastChannel` clears caches and re-hydrates when another tab
  changes tenant or impersonation.
- **Tenant-scoped query keys** prevent cache leakage.
- **SSE** via `@microsoft/fetch-event-source` with a demo ticker when no backend exists.
- **OIDC** via `react-oidc-context` when configured, mock session otherwise.

### Keyboard
- `⌘/Ctrl + K` — command palette (every authorized module, recent modules, workspace,
  access role and actions).
- `⌘/Ctrl + B` — collapse/expand the secondary sidebar.
- `Alt + 1…9` — jump to modules; the module contract supplies the shortcut.
- `?` — shortcut cheat-sheet.

## Project structure

```text
src/
├─ app/                     # entry, providers, bootstrap loader, sign-in
├─ core/
│  ├─ api/                  # contracts, fixtures, mock backend, TanStack queries
│  ├─ components/
│  │  ├─ ui/                # shadcn-style primitives + page kit
│  │  ├─ shell/             # 7 layout zones, palette, notifications, profile
│  │  └─ guards/            # AccessGuard, feature flags, error boundaries
│  ├─ hooks/                # nav, shortcuts, drafts, SSE, theme, cross-tab
│  ├─ registries/           # page registry + lazy widget registry
│  ├─ store/                # shell config, navigation memory, notifications, UI
│  └─ utils/                # http client, theme engine, i18n, nav model, CASL
├─ modules/
│  ├─ accounting/           # invoices page + period widget
│  ├─ dashboard/            # command center
│  ├─ hrm/                  # directory + leave approvals + leave widget
│  ├─ inventory/            # stock + capacity widget
│  └─ sales/                # pipeline + velocity widget
└─ routes/                  # TanStack Router tree + workspace route
```

**Module isolation:** pages and widgets import only from `@/core/*`. Cross-module
interaction happens via URL deep links, the command palette and shared core contracts.

## Backend integration seam

`src/core/api/shell-queries.ts` is the only place that chooses mock vs. HTTP. To connect a
real platform:

1. Set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL`.
2. Replace the local contract types with Kubb-generated ones (they mirror the same shapes).
3. Wire `/api/user/profile`, `/api/tenant/config`, `/api/system/modules`,
   `/api/notifications` and the SSE stream.
4. Add module endpoints under `src/modules/<module>/api` using the shared `httpClient`.

## Verification

- `npm run typecheck` — strict TypeScript, no `any`, no placeholders.
- `npm run build` — production bundle.
- Rendered and exercised in headless Chrome at 1440×980 and 390×844: no console errors.
- Behaviour verified via CDP: module memory restore, drawer push/back, palette search,
  sidebar collapse, clean URLs.

Screenshots live in `docs/screenshots/`.

## Further reading

- [Architecture notes](docs/ARCHITECTURE.md) — zone-by-zone implementation, data flow,
  history policy, memory model, resilience and integration guidance.
- [Screenshots](docs/screenshots) — desktop light/dark, tenant theming, mobile dock/sheets,
  command palette, impersonation and more.

## Local verification scripts

scripts/ contains the headless-Chrome checks used during development:
functional.mjs (URL/memory/history assertions), capture.mjs and verify-production.mjs
(screenshot capture at true desktop/mobile viewports). They require Chrome started with
--remote-debugging-port=9333 and the app running locally.


> Requires Node.js 22.6+ (Node 24 recommended) so Vite can load the TypeScript
> config through the native loader.


## Preview

![BuzMag desktop dashboard](docs/screenshots/desktop-dashboard.png)

![BuzMag mobile workspace](docs/screenshots/mobile-dashboard.png)

More states (dark theme, tenant branding, CLI palette, impersonation, mobile sheets) are in
[docs/screenshots](docs/screenshots).



## AI agent skill

This repository ships a portable [Agent Skills](https://agentskills.io) package so an AI can
understand BuzMag without scanning the whole project.

### Canonical skill

- `skills/buzmag-project/DIGEST.md` — fast path (~1.5k tokens): mental model, invariants,
  routing, workflow, definition of done
- `skills/buzmag-project/SKILL.md` — full skill: rationale, detailed workflow, guardrails
- `skills/buzmag-project/references/`
  - `repo-map.md` — file responsibilities, registries, modules, change impact
  - `contracts-and-state.md` — bootstrap, contracts, query keys, stores, URL policy, access, theme
  - `recipes.md` — add module/page/widget/URL state/permission/theme/SSE/draft/action
  - `verification.md` — commands, viewport checks, CDP scripts, troubleshooting

### Adapters

| Runtime | Entry point | How it uses the skill |
| :--- | :--- | :--- |
| Claude Code | `.claude/skills/buzmag-project/SKILL.md` | Auto-discovered; adapter reads the digest first, then the full skill when needed. Invoke `/buzmag-project` or let it activate. |
| OpenAI Codex / AGENTS.md tools | `AGENTS.md` | Always-on instructions; points to the canonical skill. Copy the skill to `~/.codex/skills/buzmag-project` if you want it listed as a Codex skill. |
| ChatGPT Projects | `AGENTS.md` / `DIGEST.md` / `SKILL.md` | Paste or upload as project instructions; the routing table limits reading. |
| GitHub Copilot | `.github/copilot-instructions.md` | Thin shim pointing at the skill and core rules. |
| Obsidian | `BuzMag.md` | Open the repository root as a vault; start at the hub note. |
| DSH and other Agent Skills tools | `.agents/skills/buzmag-project/` | Discovery adapter; the canonical skill is visible at `skills/buzmag-project/`. |

### Using it

Start a task with:

> Use the BuzMag project skill. Do not scan the repository.

The skill routes the agent to only the reference and source files needed for the task, then enforces
the invariants (clean URLs, data-driven nav, module isolation, replace/push, tenancy, access,
theme/density, responsive twins) and the verification checklist.

Default agent path: `AGENTS.md` (always-on) → `DIGEST.md` (fast path) → only the routed files.
The full skill and references load only for deep work. `npm run skill:check` reports the token
budgets and fails on regressions.

### Maintenance

- Edit `DIGEST.md`, the canonical `SKILL.md` and its references; adapters only route.
- Keep `name: buzmag-project` identical to the directory name.
- Keep the description trigger-oriented; it controls when the skill activates.
- Run `npm run skill:check` after edits; it also enforces the context budgets.
- The skill is documentation only; deleting it does not affect the application build.



## Obsidian vault

The repository is a ready-to-open Obsidian vault. Open the repo root, start at
[BuzMag.md](BuzMag.md), and use the graph or hub links to reach the architecture, skill references,
recipes, verification and screenshots.

- `.obsidian/app.json` uses Markdown links (portable outside Obsidian) and excludes
  `node_modules`, `dist`, `shots` and local tooling.
- Hidden adapters (`.agents`, `.claude`, `.github`) are intentionally invisible to Obsidian.
- The canonical skill is visible under `skills/buzmag-project/`.
- Setup details and editing rules: [docs/OBSIDIAN.md](docs/OBSIDIAN.md).
