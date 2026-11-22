---
name: buzmag-ui-module
description: "Use when building or updating BuzMag domain module pages, widgets, DataGrid tables, shadcn/ui dialogs/sheets, forms with IndexedDB drafts, Tailwind v4 semantic styling, CASL action gates, or responsive desktop/mobile UI."
compatibility: "Agent Skills open standard. Claude Code adapter for skills/buzmag-ui-module."
---

# BuzMag UI & Module — Claude Code Adapter

Canonical skill: `skills/buzmag-ui-module/SKILL.md`.
Also consult `skills/buzmag-project/references/recipes.md` and `docs/memory/MEMORY.md`.

- Enforce module isolation (`src/modules/*` -> `@/core/*` only) and register pages in `page-registry.tsx`.
- Use `WorkspaceTableShell` + `<DataGrid fillViewport />` for table pages (`PageShell`/`PageHeader`/`Panel` for overviews), `useOrgAutoDraft`, `validateWithZod`, semantic tokens, and `<Can>`.
- Keep desktop (`hidden lg:flex`) and mobile (`lg:hidden`) twins functional.
- Verify with `npm run typecheck`, `npm run build`, and `npm run skill:check`.
