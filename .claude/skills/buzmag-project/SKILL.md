---
name: buzmag-project
description: "Use when developing, extending, reviewing, or debugging the BuzMag ERP app shell in this repository: modules, menus, routes, pages, widgets, permissions, feature flags, themes, density, navigation memory, command palette, bootstrap, SSE, drafts, or build verification. Also use when onboarding an AI agent to BuzMag architecture and conventions."
compatibility: "Agent Skills open standard. Claude Code adapter for the canonical BuzMag project skill."
---

# BuzMag Project — Claude Code Adapter

**Fast path:** `skills/buzmag-project/DIGEST.md` (~1.5k tokens).
**Full skill:** `skills/buzmag-project/SKILL.md` for architecture or deep recipes.
This adapter only ensures Claude Code discovers the skill.

Read the digest first, then only the references it routes to. Do not scan the repository.
If both files are unavailable, stop and tell the user.

## Guardrails

- No Next.js or SSR; Vite + React 19 + TanStack Router.
- Clean URLs: no tenant/locale/token in the path; use `http-client.ts` headers.
- Data-driven navigation from contracts/fixtures; never hardcode menus.
- `src/modules/*` imports only `@/core/*`.
- Views use `replace: true`; drill-downs push.
- Query keys include tenant, language and effective user.
- CASL + feature flags filter nav and guard pages.
- Semantic theme tokens and functional desktop/mobile twins.
- No `any`, TODO stubs or placeholders.
- Verify with `npm run typecheck` and `npm run build`.
