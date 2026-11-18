---
title: BuzMag Workspace
aliases:
  - BuzMag
  - BuzMag ERP
tags:
  - buzmag
  - erp
  - architecture
  - memory
  - agent-skill
  - moc
status: active
updated: 2026-11-18
---

# BuzMag Workspace

> [!info] Obsidian Vault & AI Brain Hub
> Open the repository root as an Obsidian vault. `.obsidian/app.json` excludes `node_modules/`, `dist/`,
> `shots/`, `openapi/`, and `src/core/api/generated/` so graph view and search stay clean and fast.
> Humans and AI agents share the exact same **4-Tier Memory & Skill System** linked below.

## 1. Living Memory & Architecture (Start Here)

| Note | Role | Who Uses It |
| :--- | :--- | :--- |
| [Living Memory](docs/memory/MEMORY.md) | 4-Tier memory overview, 12-module maturity matrix, update protocol | Humans & AI |
| [Architecture Decisions](docs/memory/DECISIONS.md) | ADRs (`ADR-001` to `ADR-010`) explaining why BuzMag is built this way | Humans & AI |
| [Engineering Learnings](docs/memory/LEARNINGS.md) | Hard-won fixes (`LRN-001` to `LRN-007`): Kubb scoping, drafts, Vite/CDP | Humans & AI |
| [Elsa 3.9 Schema](docs/memory/ELSA-SCHEMA.md) | Verified Elsa JSON/API wire schemas + adapter map | Humans & AI |`r`n| [Digest](skills/buzmag-project/DIGEST.md) | Tier 1 fast-path operational capsule (~1.5k tokens) | AI entry / quick ref |
| [Architecture Notes](docs/ARCHITECTURE.md) | Deep zone-by-zone rationale, bootstrap, URL policy, resilience | Humans & AI |
| [README](README.md) | Setup, environment variables, commands, overview | Humans |
| [Obsidian Guide](docs/OBSIDIAN.md) | Vault settings, graph colors, editing rules | Humans |

## 2. Agent Skills & Playbooks

| Skill / Reference | Focus |
| :--- | :--- |
| [Project Skill](skills/buzmag-project/SKILL.md) | Core shell architecture, non-negotiables, workflow |
| [Kubb & Data Skill](skills/buzmag-kubb-data/SKILL.md) | OpenAPI codegen (`kubb.config.ts`), `scopedQueryOptions`, Zod v4, Mock/HTTP switch |
| [UI & Module Skill](skills/buzmag-ui-module/SKILL.md) | React 19, `shadcn/ui`, `page-kit`, `DataGrid`, `useOrgAutoDraft`, Tailwind v4 |
| [Repository Map](skills/buzmag-project/references/repo-map.md) | Exact file map across `app/`, `core/`, `routes/`, `modules/` |
| [Contracts & State](skills/buzmag-project/references/contracts-and-state.md) | Bootstrap sequence, query keys, stores, URL search keys, CASL, themes |
| [Recipes](skills/buzmag-project/references/recipes.md) | Step-by-step playbooks for new modules, Kubb pages, widgets, permissions |
| [Verification](skills/buzmag-project/references/verification.md) | Typecheck, build, `skill:check`, viewport checks, CDP scripts |

> [!tip] Multi-Agent Discovery
> `AGENTS.md` (always-on) -> `skills/buzmag-project/DIGEST.md` -> `docs/memory/MEMORY.md` -> routed skill.
> `.agents/skills.json` registers `skills/` for Antigravity; hidden adapters live in `.agents/skills/*` and `.claude/skills/*`.

## 3. System Snapshot

BuzMag is a **Vite 8 + React 19 + TypeScript 7 SPA** for modular ERP operations:
- **Data-driven contract shell:** Modules, menus, icons, permissions, flags, and tenant branding arrive from `/api/*` (or `src/core/api/fixtures.ts` when `VITE_USE_MOCK_API=true`). Unregistered menus render `ContractViewPage`.
- **Active modules:**
  - `organization` — 10 full Kubb-powered CRUD/tree/grid pages (`legal-entities`, `cost-centers`, `jobs`, `organization-units`, `positions`, `position-delegations`, `unit-types`, `job-grades`, `job-families`, `document-types`)
  - `dashboard`, `sales`, `accounting`, `inventory`, `hrm` — 5 reference pages + 4 lazy sidebar widgets
  - `workflows` — 3 scaffold pages (`definitions`, `running`, `labels`) + 1 contract (`assignment`)
  - `procurement`, `analytics`, `reports`, `settings`, `admin` — contract-driven views
- **Clean URLs:** `/$moduleId/$menuId?section=&tab=&q=&inspectId=...` — views replace history; `inspectId` pushes.

## 4. Verification & Maintenance

```bash
npm run typecheck
npm run build
npm run skill:check
npm run api:generate
npm run dev        # http://127.0.0.1:5173
```

Run `npm run skill:check` after editing any memory note, skill, or vault doc.

