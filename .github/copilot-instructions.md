# GitHub Copilot — BuzMag

**Read order:**
1. `skills/buzmag-project/DIGEST.md`
2. `docs/memory/MEMORY.md`
3. Routed skill (`skills/buzmag-project/`, `skills/buzmag-kubb-data/`, `skills/buzmag-ui-module/`)

Do not crawl `node_modules/`, `dist/`, `shots/`, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`.

## Invariants
- Vite + React 19 + TanStack Router SPA; never Next.js or SSR.
- Data-driven nav and permissions from server contracts (`VITE_USE_MOCK_API=false`) or `core/api/fixtures.ts` (`true`).
- Use Kubb-generated hooks/types/Zod via `http-client.ts` and `scopedQueryOptions` (tenant + language + effective user). Never hand-edit `src/core/api/generated/*`.
- Clean URLs: no tenant/locale in path; views replace, `inspectId` pushes.
- Module isolation: `src/modules/*` imports only `@/core/*` and own files.
- Guard routes/actions with CASL (`AccessGuard`, `<Can>`) + feature flags.
- Use shadcn/ui primitives (`src/core/components/ui/*`), semantic tokens, rem density scaling, and keep desktop/mobile twins functional. Always wrap shadcn/ui primitives for custom behavior instead of editing `src/core/components/ui/*` directly so UI updates stay safe.
- Verify with `npm run typecheck`, `npm run build`, and `npm run skill:check`. Update `docs/memory/` when patterns or modules change.
