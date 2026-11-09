# Claude Code — BuzMag

Read `skills/buzmag-project/DIGEST.md` first. Open the full `skills/buzmag-project/SKILL.md` only for
architecture changes or when the digest is insufficient. The auto-discovered adapter is
`.claude/skills/buzmag-project/SKILL.md`; `/buzmag-project` also works.

Do not scan the repository. Use the digest routing table and targeted searches.

Hard rules: no Next.js; tenant-free clean URLs; data-driven nav; module isolation
(`src/modules/*` → `@/core/*`); views replace, drill-downs push; tenant-scoped query keys;
CASL + feature flags; semantic theme tokens; functional desktop/mobile twins.

Verify with `npm run typecheck` and `npm run build`. Update docs when architecture changes.
