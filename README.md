# BuzMag-Client

See [Production deployment with Docker Compose](deploy/docker/README.md).

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Bugs](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=bugs)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=coverage)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Duplicated Lines (%)](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=duplicated_lines_density)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Lines of Code](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=ncloc)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)
[![Vulnerabilities](https://sonarcloud.io/api/project_badges/measure?project=VillSource_BuzMag-Client&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=VillSource_BuzMag-Client)

**BuzMag-Client** is the web frontend for the BuzMag enterprise workspace platform. Built with React 19, TypeScript, Vite, and TanStack, it provides a responsive desktop and mobile interface for operations, HR/people management, approvals, visual workflow automation, real-time messaging, file management, and system administration.

## Key Modules

- **Organization** — Legal entities, org units & hierarchy tree, unit types, cost centers, job architecture (families, grades, jobs), positions, and reference types.
- **People (HR & Workforce)** — Persons, workers, lifecycle & costing actions, leave types/policies/balances/requests, shifts & schedules, team roster matrix, and transactions.
- **Workflows (Elsa Studio)** — Visual flowchart and state-machine designer (`@xyflow/react` + `elkjs`), Monaco-powered JS expression editor, labels, and live running instance inspection/execution timelines.
- **Approvals** — My tasks, awaiting approvals queue, document snapshot cards, and task detail actions.
- **Chat** — Real-time direct messages and channels powered by SignalR, with mentions, replies, reactions, pinned messages, search, and image/file attachments.
- **Files** — Drive-style workspace with grid/list views, upload queue, thumbnails, metadata sheet, and PDF/media preview.
- **Admin Console** — Identity management (users, groups, roles & permissions, active sessions) and master data (currencies & exchange rates, finance/tax/payment terms, geography, holiday calendars, sequences, time zones, and units of measure).
- **Shell & Profile** — Responsive desktop rail / mobile bottom dock, command dialog, notifications, and user profile/session settings.

## Tech Stack

| Layer                 | Technologies                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------ |
| **Core**              | React 19, TypeScript 7, Vite 8                                                             |
| **Routing & Data**    | TanStack Router, TanStack React Query v5, Zod                                              |
| **API Codegen**       | Kubb (OpenAPI → TypeScript types, Fetch clients, React Query hooks, Zod schemas)           |
| **UI & Styling**      | Tailwind CSS v4, `@base-ui/react`, `@shadcn/react`, Lucide Icons, Recharts                 |
| **Rich Components**   | `@xyflow/react`, `elkjs`, Monaco Editor, `react-pdf`, Shiki                                |
| **Auth & Realtime**   | `oidc-client-ts`, `@microsoft/signalr`                                                     |
| **Quality & Testing** | Vitest (`@vitest/coverage-v8`), Oxlint (`eslint-plugin-sonarjs`), Oxfmt, Husky, SonarCloud |

## Getting Started

### Prerequisites

- **Node.js** 24+ (matching CI)
- **pnpm** 10+

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

Starts the Vite development server (default: port `3000`).

### Build & Preview

```bash
pnpm build
pnpm preview
```

## Available Scripts

| Command              | Description                                                   |
| -------------------- | ------------------------------------------------------------- |
| `pnpm dev`           | Start local development server                                |
| `pnpm build`         | Type-check (`tsc -b`) and build for production (`vite build`) |
| `pnpm preview`       | Preview the production build locally                          |
| `pnpm lint`          | Run Oxlint (including SonarJS rules)                          |
| `pnpm format`        | Format code with Oxfmt                                        |
| `pnpm format:check`  | Check formatting without modifying files                      |
| `pnpm test`          | Run unit tests with Vitest                                    |
| `pnpm test:coverage` | Run tests with V8 coverage report (`coverage/lcov.info`)      |
| `pnpm test:report`   | Generate HTML and LCOV coverage reports                       |
| `pnpm api:fetch`     | Fetch the latest OpenAPI schema                               |
| `pnpm api:generate`  | Generate API clients, hooks, types, and Zod schemas with Kubb |
| `pnpm api:sync`      | Run `api:fetch`, `api:generate`, and refresh the codebase map |
| `pnpm ai:map`        | Regenerate `.agents/memory/codebase-map.md`                   |

## Project Structure

```text
src/
├── adapters/         # Shell and domain data adapters
├── api/
│   ├── client.ts     # Shared HTTP client wrapper (OIDC bearer token injection)
│   └── generated/    # Kubb-generated OpenAPI clients, hooks, types, and Zod schemas (do not edit)
├── components/
│   ├── ui/           # shadcn/ui primitives (do not edit)
│   └── <feature>/    # Feature modules (admin-console, approvals, chat, files, organization, people, workflows, shell, profile)
├── hooks/            # Custom React hooks (use-*.ts)
├── lib/              # Domain helpers, parsers, auth, and SignalR realtime utilities
├── routes/           # Thin TanStack Router file-based routes
├── App.tsx           # Root provider tree
├── main.tsx          # App entry point
└── routeTree.gen.ts  # Auto-generated TanStack route tree (do not edit)
```

## Code Quality & CI

CI runs on pushes to `main`, `dev`, and `release/**` and on pull requests via [`.github/workflows/sonarcloud.yml`](.github/workflows/sonarcloud.yml):

1. `pnpm install --frozen-lockfile`
2. `pnpm lint`
3. `pnpm build`
4. `pnpm test:coverage`
5. SonarCloud scan using [`sonar-project.properties`](sonar-project.properties)

Auto-generated files (`src/routeTree.gen.ts`, `src/api/generated/**`, `src/gen/**`) and vendored UI primitives (`src/components/ui/**`, `src/components/kibo-ui/**`) are excluded from linting and SonarCloud analysis.
