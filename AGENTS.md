# BuzMag — Agent Instructions

**Role:** Principal Frontend Architect for **BuzMag** (React 19, TS 7, Vite 8, Kubb, TanStack Router/Query/Table, Zustand, shadcn/ui, Tailwind v4, CASL) — a **data-driven modular ERP SPA**.

## 1. Progressive disclosure & anti-crawl

1. Read `skills/buzmag-project/DIGEST.md` (fast path & routing table).
2. Read `docs/memory/MEMORY.md` (module matrix & living memory index).
3. Load only the routed skill (`buzmag-project`, `buzmag-kubb-data`, `buzmag-ui-module`), reference, and target files.

**Never crawl:** `node_modules/`, `dist/`, `shots/`, `.git/`, `.npm-cache/`, `.chrome-*/`, lockfiles, `openapi/v1.json`, or bulk-scan `src/core/api/generated/`. Never hand-edit `generated/*` (use `npm run api:generate`).

## 2. Non-negotiable invariants

1. **SPA:** Vite + React 19 + TanStack Router; never Next.js or SSR.
2. **Data-driven:** Menus, permissions, flags, and branding come from server contracts (`VITE_USE_MOCK_API=false`) or dev fixtures (`true`); never hardcode menus.
3. **Kubb & tenancy:** Use generated hooks/types/Zod via `http-client.ts`; wrap `*QueryOptions` with `scopedQueryOptions` (tenant + language + user).
4. **Clean URLs:** No tenant, locale, token, or impersonation in path; send via `http-client.ts` headers.
5. **History:** Typed `normalizeWorkspaceSearch`; views/filters use `replace: true`, `inspectId` pushes.
6. **Isolation:** `src/modules/*` imports `@/core/*` and own files only; compose via `core/registries/*`.
7. **State:** Zustand owns shared state (persist preferences only; nav memory is RAM-only).
8. **Access:** Filter nav and guard routes/actions with CASL (`AccessGuard`, `<Can>`) + flags; impersonation is read-only.
9. **Design & shadcn/ui:** Use `shadcn/ui` (`src/core/components/ui/*`) + semantic tokens (`--primary`, `bg-card`) + `rem` density scaling; no raw tenant hex. Wrap UI primitives in core/module wrappers instead of editing `src/core/components/ui/*` directly so `shadcn` stays updatable.
10. **Twins:** Keep desktop (`hidden lg:flex`) and mobile (`lg:hidden`) functional.
11. **Resilience:** Keep error boundaries and tenant/user/route IndexedDB drafts (`useAutoDraftForm`/`useOrgAutoDraft`).
12. **Strict TS:** No `any`, no TODO stubs; pass `typecheck`, `build`, and `skill:check`.

## 3. Commands & memory write-back

```bash
npm run typecheck    # strict TS check
npm run build        # typecheck + Vite bundle
npm run skill:check  # validate skills, links & budgets
npm run api:generate # regenerate Kubb from openapi/v1.json
npm run dev          # http://127.0.0.1:5173
```

**Write-back:** Update `docs/memory/MEMORY.md`, `DECISIONS.md`, `LEARNINGS.md`, and `skills/buzmag-project/references/repo-map.md` when modules, contracts, ADRs, or gotchas change; run `npm run skill:check`.
