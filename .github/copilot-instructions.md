# GitHub Copilot — BuzMag

Project instructions for Copilot. The full portable skill is:

    skills/buzmag-project/SKILL.md

Read it (and the relevant reference) before non-trivial changes. Do not scan the whole repository.

- Vite + React 19 + TanStack Router; never Next.js or SSR.
- Clean URLs: no tenant/locale in the path; use `http-client.ts` headers.
- View changes replace history; drill-downs push.
- Navigation is data-driven from `core/api/fixtures.ts`; never hardcode menus.
- `src/modules/*` imports only `@/core/*`.
- Every query key includes tenant, language, and effective user.
- Filter nav and guard pages with CASL + feature flags.
- Use semantic theme tokens and rem spacing.
- Verify with `npm run typecheck` and `npm run build`.
