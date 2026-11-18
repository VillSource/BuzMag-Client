# BuzMag Workspace

BuzMag is a **modular, data-driven ERP app shell** built as a Vite + React 19 TypeScript SPA.
It pairs a VS Code / YouTube inspired desktop workspace with a Material Design 3 mobile
experience, rendering **every module, menu, permission, feature flag, and brand token from
contracts** — with a bundled dev mock backend and Kubb-generated OpenAPI endpoints for domain modules.

> **Stack:** Vite 8 · React 19 · TypeScript 7 · TanStack Router · TanStack Query v5 · TanStack Table v8 · Zustand v5 · Kubb v5 · Zod v4 · shadcn/ui (Radix) · Tailwind CSS v4 · CASL · i18next

## Quick Start

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # tsc --noEmit + production bundle
npm run preview      # serve built bundle on :4173
npm run api:generate # regenerate OpenAPI types/zod/clients/hooks via Kubb
npm run skill:check  # validate AI memory, skills, links & context budgets
```

> Requires **Node.js 22.6+** (Node 24 recommended) for Vite `--configLoader native`.

### Environment

Copy `.env.example` to `.env` and override as needed:

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_USE_MOCK_API` | `true` | `true` uses `mock-backend.ts` + `fixtures.ts` for shell bootstrap; `false` calls `VITE_API_BASE_URL`. |
| `VITE_API_BASE_URL` | empty | API origin used by `httpClient` and Kubb-generated endpoints. |
| `VITE_AUTH_MODE` | `mock` | `oidc` enables `react-oidc-context` PKCE with sessionStorage + silent renew. |
| `VITE_OIDC_AUTHORITY` / `VITE_OIDC_CLIENT_ID` / `VITE_OIDC_SCOPE` | empty | OIDC config (required when `VITE_AUTH_MODE=oidc`). |
| `VITE_ENABLE_DEMO_STREAM` | `true` | Demo SSE ticker for badges/notifications while mock API is active. |

## Architecture Highlights

- **7-Zone Adaptive Shell:** Impersonation banner, Mini Rail / MD3 floating dock, sectioned sidebar / scrollable tabs, top breadcrumb + `Cmd/Ctrl+K` command bar, lazy module widget slot, profile/tenant/role switcher, and fault-isolated `<Outlet />`.
- **Dual-Mode Data-Driven Engine:** Shell queries (`/api/user/profile`, `/api/tenant/config`, `/api/system/modules`, `/api/notifications`) run in parallel via `shell-queries.ts` (mock in dev, HTTP in prod). Any unregistered menu renders `ContractViewPage` automatically.
- **Kubb OpenAPI Integration (`kubb.config.ts`):** Generates TypeScript types, Zod v4 schemas, Axios clients (`kubb-client.ts` -> `httpClient`), and TanStack Query v5 options from `openapi/v1.json` into `src/core/api/generated/`. Queries are isolated per tenant/language/user via `scopedQueryOptions`.
- **Clean URLs & History Split:** Tenant, locale, token, and impersonation travel in `httpClient` headers — never in URL paths. View/tab/filter updates use `replace: true`; detail drawers (`inspectId`) push so browser Back closes them naturally.
- **Enterprise Hardening:** CASL abilities + feature flags (`AccessGuard`, `<Can>`), three-tier theme + `rem` density scaling (`comfortable` / `normal` / `compact`), IndexedDB auto-drafts (`useAutoDraftForm` / `useOrgAutoDraft`), cross-tab `BroadcastChannel` sync, and error boundaries around every shell surface.

## Project Structure

```text
src/
├─ app/                     # entry, providers, bootstrap loader, sign-in
├─ core/
│  ├─ api/                  # shell contracts, fixtures, mock backend, Kubb generated/*
│  ├─ components/
│  │  ├─ ui/                # shadcn/ui primitives, page-kit, DataGrid
│  │  ├─ shell/             # 7 layout zones, palette, notifications, contract view
│  │  └─ guards/            # AccessGuard, feature flags, error boundaries
│  ├─ hooks/                # nav, shortcuts, drafts, SSE, theme, cross-tab
│  ├─ registries/           # page-registry.tsx + module-widget-registry.tsx
│  ├─ store/                # shell config, navigation memory, notifications, UI
│  └─ utils/                # http-client, kubb-client, theme engine, i18n, nav-model, CASL
├─ modules/
│  ├─ organization/         # 10 full Kubb-backed CRUD/tree/grid pages + store + draft hook
│  ├─ workflows/            # 3 scaffold pages (definitions, running, labels)
│  ├─ dashboard/            # command center reference page
│  ├─ accounting/           # invoices reference page + period widget
│  ├─ hrm/                  # directory + leave approvals + widget
│  ├─ inventory/            # stock + warehouse capacity widget
│  └─ sales/                # pipeline + velocity widget
└─ routes/                  # code-based TanStack Router tree + workspace route
```

**Module isolation:** Modules under `src/modules/<name>/*` import only `@/core/*` and their own files; cross-module navigation goes through TanStack Router URLs.

## Human + AI Knowledge Vault (Obsidian + Agent Skills)

This repository implements a **4-Tier Progressive Disclosure Memory** readable by humans in **Obsidian** and by AI coding agents (Antigravity, Claude Code, Codex, Copilot) without crawling `node_modules/`, `dist/`, or `src/core/api/generated/`:

- **Vault Hub:** [BuzMag.md](BuzMag.md) — open the repo root as an Obsidian vault (`.obsidian/app.json` excludes build/generated noise and uses portable relative Markdown links).
- **Tier 0 (Always-On Entrypoints):** [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md), [.github/copilot-instructions.md](.github/copilot-instructions.md)
- **Tier 1 (Fast Path):** [skills/buzmag-project/DIGEST.md](skills/buzmag-project/DIGEST.md)
- **Tier 2 (Modular Skills & References):**
  - [skills/buzmag-project/SKILL.md](skills/buzmag-project/SKILL.md) + `references/` (`repo-map.md`, `contracts-and-state.md`, `recipes.md`, `verification.md`)
  - [skills/buzmag-kubb-data/SKILL.md](skills/buzmag-kubb-data/SKILL.md) — OpenAPI, Kubb, TanStack Query tenancy, Zod v4, Mock/HTTP switch
  - [skills/buzmag-ui-module/SKILL.md](skills/buzmag-ui-module/SKILL.md) — React 19, `shadcn/ui`, `DataGrid`, forms/drafts, Tailwind v4 tokens
- **Tier 3 (Living Memory in Obsidian):**
  - [docs/memory/MEMORY.md](docs/memory/MEMORY.md) — 12-module maturity matrix & memory write-back protocol
  - [docs/memory/DECISIONS.md](docs/memory/DECISIONS.md) — Architecture Decision Records (`ADR-001`–`ADR-010`)
  - [docs/memory/LEARNINGS.md](docs/memory/LEARNINGS.md) — Discovered gotchas & fixes (`LRN-001`–`LRN-007`)

Further reading: [Architecture Notes](docs/ARCHITECTURE.md) · [Obsidian Guide](docs/OBSIDIAN.md) · [Screenshots](docs/screenshots)
