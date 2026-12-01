---
name: project-memory
description: >-
  Use this skill when starting work in an unfamiliar area of BuzMag-Client,
  debugging recurring or non-trivial problems, recording architectural or UX
  decisions, or capturing lessons learned after solving an issue or user correction.
---

# BuzMag-Client Project Memory Workflow

Use structured, low-token memory files under `.agents/memory/` so project knowledge compounds across sessions without bloating context.

## 1. Consult Before Crawling or Debugging
1. Read `.agents/memory/codebase-map.md` first to find routes, feature slices, hooks, UI primitives, and Kubb API tag groups without scanning `src/`.
2. Read `.agents/memory/decisions.md` before introducing new UI patterns, state management, routing, or API wrappers.
3. Read `.agents/memory/lessons-learned.md` when encountering unexpected TypeScript, `oxlint`, Base UI, SignalR, OIDC, or Kubb behavior.

## 2. Recording a Lesson Learned (`lessons-learned.md`)
When a non-trivial bug, library quirk, or user correction is resolved, append a concise entry (max 6 lines):

```markdown
## LL-NNN: Short Descriptive Title
- **Symptom**: What failed or looked wrong.
- **Root Cause**: Why it happened in this codebase.
- **Prevention**: Concrete rule or pattern to follow next time.
```

## 3. Recording an Architectural or UX Decision (`decisions.md`)
When the user confirms a recurring design, UX, or architecture preference, add or update an ADR:

```markdown
## ADR-NNN: Short Decision Title
- **Status**: Active
- **Decision**: Exact convention to follow and exemplar file path(s).
- **Rationale**: One-sentence reason why this was chosen.
```

## 4. Refreshing the Codebase Map (Zero Tokens)
Whenever routes, feature directories, hooks, UI primitives, or Kubb OpenAPI hooks change, run:
```bash
pnpm ai:map
```

## 5. Pruning & Hygiene Rules
- Never log raw terminal output, transient task TODOs, or one-off typos.
- Update an existing `ADR` or `LL` entry instead of appending duplicates.
- Keep `.agents/memory/decisions.md` and `.agents/memory/lessons-learned.md` tight and scannable so every line earns its token budget.
