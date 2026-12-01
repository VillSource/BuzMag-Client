# Agent Guidelines

## Code Structure & Maintainability

- **File & component size**: Keep custom React components, hooks, adapters, and TanStack route files under 250 non-blank, non-comment lines (`eslint/max-lines`), and keep functions under 100 lines (`eslint/max-lines-per-function`).
- **Thin TanStack Router files**: Keep files in `src/routes/**` focused on route definitions, search/param validation, and loaders. Extract page layouts, UI views, and business logic into feature components (`src/components/<feature>/`) and custom hooks (`src/hooks/use-*.ts`).
- **Low complexity**: Keep cyclomatic complexity `<= 10`, SonarJS cognitive complexity `<= 15`, nesting depth `<= 3`, and function parameters `<= 4` (prefer an options/props object for multi-argument functions).

## Do Not Modify Generated or Vendored Files

- **Never edit, lint-fix, or split auto-generated files**, including TanStack Router's `src/routeTree.gen.ts`, Kubb-generated API clients (`src/gen/**`, `src/api/generated/**`), or any `*.gen.ts` / `*.generated.ts` artifacts.
- **Never edit, lint-fix, or split `shadcn/ui` primitives** in `src/components/ui/**`. Compose or wrap them in custom feature components instead.
