# Claude Code — BuzMag

**Read order:** `skills/buzmag-project/DIGEST.md` -> `docs/memory/MEMORY.md` -> routed skill (`buzmag-project`, `buzmag-kubb-data`, `buzmag-ui-module`) and target files. Do not scan the repo, `node_modules/`, `dist/`, `shots/`, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`.

**Skills:** `.claude/skills/buzmag-project/`, `.claude/skills/buzmag-kubb-data/`, `.claude/skills/buzmag-ui-module/` (canonical in `skills/*`).

**Rules:** Vite + React 19 SPA; data-driven contracts (mock dev vs HTTP prod); Kubb + `scopedQueryOptions`; tenant-free URLs (`http-client.ts` headers); views replace, `inspectId` pushes; `src/modules/*` imports `@/core/*` only; CASL + flags; semantic shadcn/Tailwind tokens (wrap `src/core/components/ui/*`, never edit primitives directly); desktop/mobile twins; strict TS.

**Verify & persist:** Run `npm run typecheck`, `npm run build`, and `npm run skill:check`. Record durable learnings/decisions in `docs/memory/`.
