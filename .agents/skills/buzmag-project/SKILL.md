---
name: buzmag-project
description: "Use when developing, extending, reviewing, or debugging the BuzMag ERP app shell in this repository: architecture, modules, menus, routes, registries, permissions, feature flags, themes, density, navigation memory, command palette, bootstrap, SSE, drafts, memory updates, or build verification."
compatibility: "Agent Skills open standard. Discovery adapter for skills/buzmag-project."
---

# BuzMag Project — Agent Skills Adapter

1. **Fast path:** Read `skills/buzmag-project/DIGEST.md` and `docs/memory/MEMORY.md` first.
2. **Full skill:** Load `skills/buzmag-project/SKILL.md` and only the references/files it routes to. Never crawl `node_modules/`, `dist/`, `shots/`, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`.
3. **Domain skills:** Load `skills/buzmag-kubb-data/SKILL.md` for OpenAPI/Kubb/Query/Zod work and `skills/buzmag-ui-module/SKILL.md` for module UI/DataGrid/form work.

## Non-negotiables
- Vite + React 19 + TanStack Router SPA; never Next.js or SSR.
- Data-driven contracts (dev mock vs live API); clean URLs (`http-client.ts` headers).
- Kubb queries wrapped in `scopedQueryOptions`; `src/modules/*` imports `@/core/*` only.
- Views use `replace: true`; `inspectId` pushes. CASL + feature flags; semantic tokens; desktop/mobile twins.
- Verify with `npm run typecheck`, `npm run build`, and `npm run skill:check`.
