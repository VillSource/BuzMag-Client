---
name: buzmag-kubb-data
description: "Use when integrating OpenAPI endpoints, modifying kubb.config.ts, using generated TanStack Query hooks/Zod schemas, scoping multi-tenant query keys, invalidating caches, or working with BuzMag's dev mock backend vs live HTTP API switch."
compatibility: "Agent Skills open standard. Discovery adapter for skills/buzmag-kubb-data."
---

# BuzMag Kubb & Data — Agent Skills Adapter

Read the canonical skill: `skills/buzmag-kubb-data/SKILL.md`.
Also check `docs/memory/MEMORY.md` and `docs/memory/LEARNINGS.md` before modifying API bindings.

- Never hand-edit `src/core/api/generated/*` or bulk-scan `openapi/v1.json` / `generated/`.
- Wrap Kubb `*QueryOptions` with `scopedQueryOptions` (tenant + language + effective user).
- Keep `http-client.ts` as the sole header-injecting Axios transport (`kubb-client.ts`).
- Verify with `npm run typecheck`, `npm run build`, and `npm run skill:check`.
