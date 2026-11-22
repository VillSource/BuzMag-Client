---
title: BuzMag Living Memory
aliases:
  - Project Memory
  - BuzMag Memory MOC
tags:
  - buzmag
  - memory
  - moc
  - agent-skill
  - obsidian
status: active
updated: 2026-11-18
---

# BuzMag Living Memory

> [!info] Human + AI Shared Brain
> This note is the canonical **Tier 3 Living Memory** for both human engineers (via Obsidian) and AI coding agents.
> Pair it with [Digest](../../skills/buzmag-project/DIGEST.md) to understand the whole system in seconds without scanning the repository.

## 1. 4-Tier Memory & Context Architecture

BuzMag uses **Progressive Disclosure** so agents never suffer context rot or waste tokens crawling `node_modules/`, `dist/`, or `src/core/api/generated/`:

| Tier | Files | Purpose | When Loaded |
| :--- | :--- | :--- | :--- |
| **Tier 0** | `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md` | Principal Architect role, anti-crawl guardrails, 12 hard invariants | Always-on (~500 tokens) |
| **Tier 1** | [Digest](../../skills/buzmag-project/DIGEST.md) | 60-second system mental model & task routing table | Session start |
| **Tier 2** | [Project Skill](../../skills/buzmag-project/SKILL.md), [Kubb & Data Skill](../../skills/buzmag-kubb-data/SKILL.md), [UI & Module Skill](../../skills/buzmag-ui-module/SKILL.md), [References](../../skills/buzmag-project/references/repo-map.md) | Stack procedures, Kubb tenancy rules, `DataGrid`/form patterns | On-demand per task |
| **Tier 3** | [Living Memory](MEMORY.md), [Decisions](DECISIONS.md), [Learnings](LEARNINGS.md), [Architecture](../ARCHITECTURE.md) | Current module maturity, ADRs, hard-won debugging fixes | Task routing & closeout |

---

## 2. Module & Feature Maturity Matrix (13 Modules)

All modules are declared dynamically via `/api/system/modules` (dev default: `src/core/api/fixtures.ts`). Unregistered menus automatically fall back to `ContractViewPage`.

| Group | Module | Registered Pages | Data & State Backing | Widget (`module-widget-registry.tsx`) |
| :--- | :--- | :--- | :--- | :--- |
| `primary` | `dashboard` | `overview` (`dashboard-page.tsx`); `tasks`, `briefing` use ContractView | Shell contracts/fixtures | — |
| `primary` | `chat` | **1 full 3-pane realtime page:** `workspace` (`chat-workspace-page.tsx`, `hideSecondaryNav: true`, Channels + DMs, cursor-paged timeline, threads, reactions, pins, search, read receipts, typing indicators, 3-step `Files` upload/download, Smart/Dumb containers) | Global SignalR (`/api/v1/realtime/hub`) + Presence (`/api/v1/realtime/presence`) + Core Identity (`identity` tag) + Kubb `chat` & `files` tags + `useChatStore` + IndexedDB drafts (`useChatDraft`) | — |
| `primary` | `sales` | `pipeline` (`pipeline-page.tsx`); `quotes`, `accounts`, `contacts` use ContractView | Shell contracts/fixtures | `sales-pipeline-velocity` |
| `primary` | `accounting` | `invoices` (`invoices-page.tsx`, demo IndexedDB draft dialog); `receipts`, `bills`, `payments`, `journal`, `accounts` use ContractView | Shell contracts/fixtures | `accounting-period-status` |
| `primary` | `inventory` | `stock` (`stock-page.tsx`); `transfers`, `locations`, `capacity` use ContractView | Shell contracts/fixtures | `warehouse-capacity` |
| `primary` | `hrm` | `employees` (`employees-page.tsx`); `org-chart`, `leave`, `attendance`, `payroll` use ContractView | Shell contracts/fixtures | `hrm-pending-leaves` |
| `pinned` | `organization` | **11 full pages:** `org-chart` (first in `common`, `@xyflow/react` True Spatial OU Containers via `parentId` subflows + nested Position trees + flat-grid wrapping + cross-OU overlay edges + dotted-line twin nodes + focus breadcrumbs + `OrgChartText` long-text clamping), `legal-entities`, `cost-centers`, `jobs`, `organization-units`, `positions`, `position-delegations`, `unit-types`, `job-grades`, `job-families`, `document-types` | Kubb OpenAPI hooks (`scopedQueryOptions`) + Zod v4 + `OrgDataTable` + `@xyflow/react` + `useOrganizationStore` (RAM) + `useOrgAutoDraft` | — |
| `pinned` | `workflows` | **4 full pages:** `definitions` (`CreateWorkflowDialog` + Flowchart/Sequence/State Machine selector), `definition-editor` (`/workflows/defindation/$workflowId/edit`, tailored studios for `Elsa.Flowchart` nested subflows, `Elsa.Sequence` linear pipeline, and `Elsa.StateMachine` states/transitions), `running` (live React Flow instance telemetry; row/Eye click pushes full-page `/workflows/running/$instanceId`, legacy `?inspectId=` drawer kept for old links), `labels`; `assignment` uses ContractView | Kubb/Elsa OpenAPI (`elsa` tag, `scopedWorkflowQueryOptions`) + `@xyflow/react` Studio + `useWorkflowsStore` (persisted panel prefs) + per-workflow IndexedDB `workflow-local-drafts` | — |
| `pinned` | `procurement` | ContractView (`orders`, `suppliers`) | Contract fallback | — |
| `pinned` | `analytics` | ContractView (`revenue`, `cohorts`, `forecast`) | Contract fallback | — |
| `pinned` | `reports` | ContractView (`finance`, `tax`, `stock`) | Contract fallback | — |
| `more` | `settings` | ContractView (`preferences`, `branding`, `roles`, `audit`) | Contract fallback | — |
| `more` | `admin` | ContractView (`tenants`, `flags` — gated by `admin_console` + `manage Tenant`) | Contract fallback | — |

---

## 3. Data-Driven & Mock Architecture Snapshot

- **Shell bootstrap (`src/core/api/shell-queries.ts`):** Parallel `useQueries` for `profile`, `tenant`, `modules`, and `notifications`.
  - When `VITE_USE_MOCK_API !== 'false'` (default in dev), calls `mock-backend.ts` + localized `fixtures.ts` (`en` / `th`, 3 tenants, 3 roles, impersonation personas).
  - When `VITE_USE_MOCK_API=false`, calls live endpoints via `httpClient` (`Authorization`, `Accept-Language`, `X-Tenant-ID`, `X-Impersonate-User`, `X-Client`).
- **Kubb API layer (`kubb.config.ts`):** Generates TypeScript types, Zod v4 schemas, Axios clients (`kubb-client.ts` -> `httpClient`), and TanStack Query v5 options from `openapi/v1.json` into `src/core/api/generated/`. Always wrap `*QueryOptions` with `scopedQueryOptions` for tenant/user cache isolation.
- **Kubb OpenAPI Tags Present:** `audits`, `billing`, `catalog`, `chat`, `costCenters`, `documentTypes`, `elsa`, `files`, `health`, `humanResource`, `identity`, `jobFamilies`, `jobGrades`, `jobs`, `legalEntities`, `notifications`, `oidc`, `oidcApplications`, `organizationUnits`, `organizationUnitTypes`, `playGround`, `positionDelegations`, `positions`, `SSE`, `tenants`, `tickets`, `villsourceBuzMagApi`, `webhooks`.

---

## 4. Deep Dive Notes

- [Architecture Decisions (ADRs)](DECISIONS.md) — why BuzMag uses SPA routing, clean URLs, Kubb scoping, `replace` vs `push`, RAM nav memory, and 3-tier theming.
- [Engineering Learnings](LEARNINGS.md) — discovered gotchas, IndexedDB hydration race guards, debounced search pagination resets, Windows Vite flags, and CDP checks.
- [Vault Hub](../../BuzMag.md) — root Obsidian Map of Content.

---

## 5. Self-Updating Memory Protocol (Human & AI)

Whenever a feature, bugfix, refactor, or OpenAPI sync completes:

1. **New module, page, widget, or registry change:** Update the matrix in this `MEMORY.md` and [Repo Map](../../skills/buzmag-project/references/repo-map.md).
2. **Architectural or convention change:** Append an `ADR-NNN` entry to [Decisions](DECISIONS.md) (never silently overwrite old rationale).
3. **Non-obvious bug, quirk, or reusable tip:** Append an `LRN-NNN` entry to [Learnings](LEARNINGS.md).
4. **OpenAPI spec regenerated (`npm run api:generate`):** Note newly wired tags here and update [Kubb & Data Skill](../../skills/buzmag-kubb-data/SKILL.md) if conventions evolved.
5. **Validate:** Run `npm run skill:check` so Markdown links, skill adapters, and token budgets stay green.

- [Elsa 3.9 Schema](ELSA-SCHEMA.md) — Elsa JSON/API wire facts + `workflows/adapters/`.
