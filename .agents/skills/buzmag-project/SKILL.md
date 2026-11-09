---
name: buzmag-project
description: "Use when developing, extending, reviewing, or debugging the BuzMag ERP app shell in this repository: modules, menus, routes, pages, widgets, permissions, feature flags, themes, density, navigation memory, command palette, bootstrap, SSE, drafts, or build verification. Also use when onboarding an AI agent to BuzMag architecture and conventions."
compatibility: "Agent Skills open standard. Discovery adapter for the canonical BuzMag skill."
---

# BuzMag Project — Agent Skills Adapter

**Fast path:** read `skills/buzmag-project/DIGEST.md` first (~1.5k tokens). It covers the mental
model, invariants, routing, workflow and verification.

**Full skill:** read `skills/buzmag-project/SKILL.md` for architecture changes or when the digest
is insufficient, then load only the references it routes to. Never scan the repository.

If the digest or canonical skill is unavailable, stop and ask the user.

## If you read nothing else

- Vite + React 19 + TanStack Router; no Next.js or SSR.
- Clean URLs: tenant/locale/token only in headers, never the path.
- Data-driven navigation; never hardcode menus.
- `src/modules/*` imports only `@/core/*`.
- Views use `replace: true`; drill-downs push.
- Verify with `npm run typecheck` and `npm run build`.
