---
title: BuzMag Workspace
aliases:
  - BuzMag
  - BuzMag ERP
tags:
  - buzmag
  - erp
  - architecture
  - agent-skill
  - moc
status: active
updated: 2026-11-09
---

# BuzMag Workspace

> [!info] Vault hub
> This note is the map of content for the BuzMag repository. Open the repository root as an
> Obsidian vault; the `.obsidian/` settings exclude `node_modules`, `dist` and verification
> artifacts. Start with the links below, or use the graph to explore the skill references.

## Start here

| Note | Why read it |
| :--- | :--- |
| [Digest](skills/buzmag-project/DIGEST.md) | Fast path: the 1–2k-token operational summary |
| [README](README.md) | Setup, features, environment, run commands |
| [Architecture](docs/ARCHITECTURE.md) | Zone-by-zone rationale, bootstrap, URL policy, resilience |
| [Agent skill](skills/buzmag-project/SKILL.md) | The canonical AI entry point and invariants |
| [Repository map](skills/buzmag-project/references/repo-map.md) | Where every file lives and what changes together |
| [Contracts and state](skills/buzmag-project/references/contracts-and-state.md) | Data shapes, stores, query keys, URL state |
| [Recipes](skills/buzmag-project/references/recipes.md) | Step-by-step change playbooks |
| [Verification](skills/buzmag-project/references/verification.md) | Commands, viewport checks, debugging |
| [Obsidian guide](docs/OBSIDIAN.md) | How this vault is configured |

> [!tip] For AI agents
> `AGENTS.md` is the always-on entry point for OpenAI Codex and generic agents.
> `CLAUDE.md` plus the hidden `.claude/skills/buzmag-project/` adapter serve Claude Code.
> The hidden `.agents/skills/buzmag-project/` adapter serves Agent Skills runtimes.
> All adapters point to the visible canonical skill at `skills/buzmag-project/`.

## What BuzMag is

BuzMag is a **data-driven ERP app shell** built as a Vite + React 19 SPA. The backend owns
modules, sections, menus, permissions, feature flags, branding and locale; the client renders the
contract, routes deep links, remembers per-module navigation and hardens the experience.

- Desktop: VS Code-style Mini Rail, sectioned sidebar, breadcrumb/Cmd-K top bar.
- Mobile: Material Design 3 floating dock, 2-line section selector, scrollable tabs.
- Mock API by default; OIDC/HTTP via environment.
- Reference pages: Dashboard, Accounting invoices, Inventory stock, HRM people, Sales pipeline.

## Layout

| Layer | Paths |
| :--- | :--- |
| App / providers / bootstrap | `src/app/` |
| Shell, UI kit, guards, hooks, stores, registries | `src/core/` |
| Domain modules | `src/modules/` |
| Router tree | `src/routes/` |
| Architecture and vault docs | `docs/` |
| Canonical agent skill | `skills/buzmag-project/` |

## Routes

- `/` — first authorized module/menu
- `/$moduleId` — remembered or first visible menu
- `/$moduleId/$menuId?section=&tab=&q=&inspectId=` — workspace

View switches use `replace`; drill-down drawers use push. URLs never carry tenant or locale.

## Module map

| Module | Page | Widget |
| :--- | :--- | :--- |
| Dashboard | `dashboard-page.tsx` | — |
| Accounting | `invoices-page.tsx` | `accounting-period-widget.tsx` |
| Inventory | `stock-page.tsx` | `warehouse-capacity-widget.tsx` |
| People | `employees-page.tsx` | `pending-leaves-widget.tsx` |
| Sales | `pipeline-page.tsx` | `pipeline-velocity-widget.tsx` |

Other authorized menus render the contract-driven fallback view.

## Verification

~~~bash
npm run typecheck
npm run build
npm run skill:check
npm run dev        # http://127.0.0.1:5173
~~~

## Screenshots

![Desktop dashboard](docs/screenshots/desktop-dashboard.png)

![Mobile dashboard](docs/screenshots/mobile-dashboard.png)

More states: `docs/screenshots/`.

## Maintenance

- Edit `skills/buzmag-project/SKILL.md` and its `references/`; the hidden adapters only route.
- Keep `name: buzmag-project` identical to the folder name.
- Run `npm run skill:check` after skill or vault changes.
- Do not add secrets to notes; `.env` is hidden from Obsidian.
