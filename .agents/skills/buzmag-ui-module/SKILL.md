---
name: buzmag-ui-module
description: "Use when building or updating BuzMag domain module pages, widgets, DataGrid tables, shadcn/ui dialogs/sheets, forms with IndexedDB drafts, Tailwind v4 semantic styling, CASL action gates, or responsive desktop/mobile UI."
compatibility: "Agent Skills open standard. Discovery adapter for skills/buzmag-ui-module."
---

# BuzMag UI & Module — Agent Skills Adapter

Read the canonical skill: `skills/buzmag-ui-module/SKILL.md`.
Also check `skills/buzmag-project/references/recipes.md` and `docs/memory/MEMORY.md`.

- `src/modules/<name>/*` imports only `@/core/*` and own files.
- Use `WorkspaceTableShell` / `PageShell` / `PageHeader` / `Panel`, core `DataGrid` (`fillViewport`), `useOrgAutoDraft`, semantic tokens, and `<Can>`.
- Views use `replace: true`; `inspectId` drawers push (`replace: false`).
- Verify desktop (`1440x980`) and mobile (`390x844`), `npm run typecheck`, `npm run build`, and `npm run skill:check`.
