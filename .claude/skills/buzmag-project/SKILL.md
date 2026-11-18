---
name: buzmag-project
description: "Use when developing, extending, reviewing, or debugging the BuzMag ERP app shell in this repository: architecture, modules, menus, routes, registries, permissions, feature flags, themes, density, navigation memory, command palette, bootstrap, SSE, drafts, memory updates, or build verification."
compatibility: "Agent Skills open standard. Claude Code adapter for skills/buzmag-project."
---

# BuzMag Project — Claude Code Adapter

**Fast path:** Read `skills/buzmag-project/DIGEST.md` and `docs/memory/MEMORY.md` first.
**Full skill:** `skills/buzmag-project/SKILL.md` (and `references/`). Do not scan the repo, `node_modules/`, `dist/`, `shots/`, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`.

## Guardrails
- Vite + React 19 + TanStack Router SPA; no Next.js/SSR.
- Data-driven nav/branding (mock dev vs HTTP prod); tenant-free clean URLs (`http-client.ts` headers).
- Wrap Kubb `*QueryOptions` with `scopedQueryOptions` (tenant + language + effective user).
- `src/modules/*` imports `@/core/*` only; views replace, `inspectId` pushes.
- CASL + flags filter nav & guard pages/actions; semantic tokens; desktop/mobile twins; strict TS.
- Verify with `npm run typecheck`, `npm run build`, and `npm run skill:check`.
