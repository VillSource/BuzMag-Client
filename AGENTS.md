# BuzMag-Client — Agent Operating Manual

## Stack & Commands
- **Stack**: React 19, TypeScript 7, Vite 8 (`@/` -> `src/`), TanStack Router + React Query v5, Kubb OpenAPI codegen, Tailwind CSS v4, `@base-ui/react` + `@shadcn/react` (`base-nova` style), `oidc-client-ts`, `@microsoft/signalr`.
- **Verify & Build**: `pnpm lint` (`oxlint` + `sonarjs` — run after code edits) | `pnpm build` (`tsc -b && vite build`) | `pnpm dev` (port 3000).
- **Codegen & Index**: `pnpm api:sync` (fetch OpenAPI + Kubb generate + refresh AI map) | `pnpm ai:map` (refresh `.agents/memory/codebase-map.md` with zero tokens).

## Token Efficiency & Navigation Protocol (Read Before Crawling)
1. **Consult the Map First**: Read `.agents/memory/codebase-map.md` before scanning `src/` for unfamiliar modules, hooks, routes, or API endpoints.
2. **No-Crawl Zones**: NEVER run broad `ls`/`grep` across `src/api/generated/**`, `src/components/ui/**`, `node_modules/**`, or `src/routeTree.gen.ts`. Look up the domain tag or UI primitive in `codebase-map.md`, then read only the exact file needed.
3. **Check Memory on Bugs & Architecture**: Before debugging non-trivial state/UI/API issues or making design choices, check `.agents/memory/lessons-learned.md` and `.agents/memory/decisions.md`.
4. **Use Workspace Skills on Demand**: Activate `.agents/skills/responsive-ui-patterns/SKILL.md` for overlays/mobile UX, `.agents/skills/feature-architecture/SKILL.md` for routes/features/API slices, and `.agents/skills/project-memory/SKILL.md` when recording new lessons or decisions.

## Code Structure, Maintainability & Low Complexity (`pnpm lint` Enforced)
- **File & Function Size**: Keep custom React components, hooks, adapters, and TanStack route files under `250` non-blank, non-comment lines (`eslint/max-lines`), and functions under `100` lines (`eslint/max-lines-per-function`).
- **Low Complexity**: Keep cyclomatic complexity `<= 10`, SonarJS cognitive complexity `<= 15`, max nesting depth `<= 3`, and function parameters `<= 4` (prefer an options/props object for multi-argument functions). Prefer early returns (`sonarjs/prefer-immediate-return`).
- **Thin TanStack Router Files**: Keep files in `src/routes/**` strictly focused on `createFileRoute`, search/param validation, and loaders. Extract page layouts, containers, and UI views into `src/components/<feature>/` and stateful logic into `src/hooks/use-*.ts` and `src/lib/<feature>/`.

## UI & Mobile UX Conventions
- **Mobile `Drawer`-First Rule**: On mobile (`useIsMobile()` from `@/hooks/use-mobile`), ALWAYS prefer `@/components/ui/drawer` (`swipeDirection="down"`, `showSwipeHandle`) over centered modal `Dialog`, side `Sheet`, or cramped popups/action menus, except brief destructive `AlertDialog` confirmations.
  - Modal forms/dialogs: `Dialog` on desktop -> bottom `Drawer` on mobile (reference: `src/components/chat/chat-responsive-modal.tsx`).
  - Side details/panels: `Sheet` on desktop -> bottom `Drawer` on mobile (reference: `src/components/chat/chat-responsive-panel.tsx`, `src/components/files/file-details-sheet.tsx`).
  - Mobile contextual/overflow menus & extra info: bottom `Drawer` action sheet (reference: `src/components/chat/chat-mobile-message-drawer.tsx`, `src/components/shell/mobile-profile-drawer.tsx`).

## Hard Guardrails — Never Modify Generated or Vendored Files
- **Never edit, lint-fix, or split auto-generated files**, including TanStack Router's `src/routeTree.gen.ts`, Kubb-generated API clients (`src/gen/**`, `src/api/generated/**`), or any `*.gen.ts` / `*.generated.ts` artifacts. Regenerate via Vite router plugin or `pnpm api:generate`.
- **Never edit, lint-fix, or split `shadcn/ui` primitives** in `src/components/ui/**`. Compose or wrap them in custom feature components under `src/components/<feature>/` instead.
- These boundaries are also deterministically enforced by `.agents/hooks.json` (`PreToolUse`).

## Continuous Memory Loop
- **Solved a tricky bug or pitfall?** Append a concise `[LL-NNN]` entry (Symptom -> Root Cause -> Prevention) to `.agents/memory/lessons-learned.md`.
- **Made an architectural or UX decision?** Record an `[ADR-NNN]` entry in `.agents/memory/decisions.md`.
- **Added/removed routes, features, or synced OpenAPI?** Run `pnpm ai:map` so `.agents/memory/codebase-map.md` stays accurate.
