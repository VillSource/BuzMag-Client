---
name: buzmag-kubb-data
description: "Use when integrating OpenAPI endpoints, modifying kubb.config.ts, using generated TanStack Query hooks/Zod schemas, scoping multi-tenant query keys, invalidating caches, or working with BuzMag's dev mock backend vs live HTTP API switch."
compatibility: "Agent Skills open standard. Claude Code adapter for skills/buzmag-kubb-data."
---

# BuzMag Kubb & Data — Claude Code Adapter

Canonical skill: `skills/buzmag-kubb-data/SKILL.md`.
Also consult `docs/memory/MEMORY.md` and `docs/memory/LEARNINGS.md`.

- Never hand-edit `src/core/api/generated/*`; run `npm run api:generate`.
- Never bulk-scan `openapi/v1.json` or `src/core/api/generated/`; list tag dirs in `hooks/` instead.
- Always wrap Kubb `*QueryOptions` with `scopedQueryOptions` so tenant/language/user keys isolate cleanly.
- Verify with `npm run typecheck`, `npm run build`, and `npm run skill:check`.
