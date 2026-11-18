---
title: Obsidian Vault Guide
tags:
  - buzmag
  - obsidian
  - docs
  - memory
status: active
updated: 2026-11-18
---

# Obsidian Vault Guide

This repository is a shared **Human + AI Knowledge Vault**. The vault root hub is [BuzMag.md](../BuzMag.md),
and the living project brain lives in [Living Memory](memory/MEMORY.md).

## Open the Vault

1. Obsidian -> **Open folder as vault**.
2. Select the repository root (the folder containing `package.json` and `BuzMag.md`).
3. Trust the vault when prompted.
4. Start at [BuzMag.md](../BuzMag.md) or [Living Memory](memory/MEMORY.md).

Do not open `.agents` or `.claude` as a vault; those hold hidden agent discovery adapters.

## What Obsidian Indexes vs. Excludes

Visible Markdown knowledge:
- [BuzMag.md](../BuzMag.md) (Vault Hub / MOC)
- `README.md`, `AGENTS.md`, `CLAUDE.md`
- `docs/memory/` (`MEMORY.md`, `DECISIONS.md`, `LEARNINGS.md`)
- `docs/` (`ARCHITECTURE.md`, `OBSIDIAN.md`, `screenshots/`)
- `skills/` (`buzmag-project`, `buzmag-kubb-data`, `buzmag-ui-module`)

Excluded via `.obsidian/app.json` (`userIgnoreFilters`) to keep search and graph clutter-free:
- `node_modules/`, `dist/`, `shots/`, `.git/`, `.npm-cache/`, `.chrome-*/`
- `src/core/api/generated/` and `openapi/` (generated OpenAPI artifacts)

## Portable Settings & Graph Colors

`.obsidian/app.json` configures:
- Relative **Markdown links** (`useMarkdownLinks: true`) instead of wikilinks, so every link works in Obsidian, GitHub, Antigravity, Claude Code, and Codex.
- Automatic link updates on file rename (`alwaysUpdateLinks: true`).
- New notes default to `docs/` and attachments to `docs/assets/`.

`.obsidian/graph.json` colors the knowledge graph into four clusters:
- **Hub (`BuzMag.md`)** — Indigo
- **Living Memory (`docs/memory/`)** — Emerald
- **Skills & Capsules (`skills/`)** — Amber
- **Architecture & Guides (`docs/`)** — Sky

`.obsidian/workspace.json` and `.obsidian/cache` are ignored by Git.

## Maintenance Rules

1. Edit canonical skills in `skills/<skill-name>/SKILL.md` (and `skills/buzmag-project/references/*`); hidden adapters in `.agents/skills/*` and `.claude/skills/*` only route.
2. Record architectural choices in [DECISIONS.md](memory/DECISIONS.md), bugfixes/gotchas in [LEARNINGS.md](memory/LEARNINGS.md), and module changes in [MEMORY.md](memory/MEMORY.md).
3. Always run `npm run skill:check` after editing vault notes or skills to verify links, frontmatter, and token budgets.
4. Never paste `.env` secrets, bearer tokens, or private tenant credentials into notes.
