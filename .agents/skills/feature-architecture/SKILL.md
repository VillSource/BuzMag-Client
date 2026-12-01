---
name: feature-architecture
description: >-
  Use this skill when adding or refactoring routes, features, Kubb API hooks,
  SignalR realtime handlers, or complex React components in BuzMag-Client so
  code follows the project slice architecture and passes oxlint/sonarjs checks
  on the first try.
---

# BuzMag-Client Feature Architecture & Low-Complexity Blueprint

Follow this slice structure to keep code modular, readable, and compliant with `.oxlintrc.json`.

## 1. Layer Responsibilities
1. **Thin Route (`src/routes/<feature>/*.tsx`)**:
   - Export only `Route = createFileRoute(...)` with search/param validation, optional `loader`, and a thin route page component imported from `src/components/<feature>/routes/`.
   - Never edit `src/routeTree.gen.ts`.
2. **Route Page & Container (`src/components/<feature>/routes/` & `containers/`)**:
   - Compose feature hooks (`use-<feature>-workspace.ts`) and connect state/handlers to presentational components.
3. **Presentational UI (`src/components/<feature>/*.tsx`)**:
   - Small, single-purpose files (`<= 250` non-blank, non-comment lines).
   - Compose `@/components/ui/*` primitives without ever modifying `src/components/ui/**`.
   - Follow `.agents/skills/responsive-ui-patterns/SKILL.md` for all modals, sheets, and mobile menus.
4. **Custom Hooks (`src/hooks/use-<feature>-*.ts`)**:
   - Separate read queries (`use-<feature>-queries.ts`), mutations (`use-<feature>-mutations.ts`), realtime sync (`use-<feature>-realtime-sync.ts`), and workspace orchestration (`use-<feature>-workspace.ts`).
5. **Pure Domain Helpers (`src/lib/<feature>/*.ts`)**:
   - API response normalization (`*-api-parsers.ts`), TanStack Query cache updaters (`*-cache-updaters.ts`), formatters, and types.

## 2. Consuming Kubb Generated APIs Safely
1. Look up the domain tag in `.agents/memory/codebase-map.md` (do not scan `src/api/generated/**`).
2. Import generated hooks from `@/api/generated/hooks/<tag>`, types from `@/api/generated/types/...`, and zod schemas from `@/api/generated/zod/...`.
3. Never edit `src/api/generated/**`. Put transport/auth customizations in `src/api/client.ts` and data transformations in `src/lib/<feature>/*-api-parsers.ts`.

## 3. First-Pass `oxlint` + `sonarjs` Checklist
- File length `<= 250` non-blank, non-comment lines; function length `<= 100` lines.
- Cyclomatic complexity `<= 10`; SonarJS cognitive complexity `<= 15`.
- Max nesting depth `<= 3` (use guard clauses and early returns).
- Max parameters `<= 4` (pass a typed options/props object for `> 4` inputs).
- Avoid duplicate branches, collapsible `if`s, redundant booleans, and intermediate variables before `return`.

## 4. Verification
After completing feature changes:
1. Run `pnpm lint` and `pnpm build`.
2. If routes, hooks, or feature directories were added/removed, run `pnpm ai:map`.
