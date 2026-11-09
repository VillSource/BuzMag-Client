---
title: Obsidian Vault Guide
tags:
  - buzmag
  - obsidian
  - docs
status: active
updated: 2026-11-09
---

# Obsidian Vault Guide

This repository is a ready-to-open Obsidian vault. The vault hub is [BuzMag.md](../BuzMag.md).

## Open the vault

1. Obsidian → **Open folder as vault**.
2. Choose the repository root (the folder containing `README.md` and `package.json`).
3. Trust the vault when prompted.
4. Open `BuzMag.md` and use it as the map of content.

Do not open `.agents` or `.claude` as a vault; those are hidden agent adapters and are not
indexed by Obsidian.

## What Obsidian indexes

Visible Markdown only:

- `BuzMag.md` (hub)
- `README.md`, `AGENTS.md`, `CLAUDE.md`
- `docs/` (architecture, screenshots, this guide)
- `skills/buzmag-project/` (DIGEST.md, full SKILL.md and four references)

Hidden paths are intentionally invisible to Obsidian:

- `.agents/skills/buzmag-project/` — Agent Skills discovery adapter
- `.claude/skills/buzmag-project/` — Claude Code adapter
- `.github/` — Copilot instructions
- `node_modules/`, `dist/`, `shots/` — excluded by `.obsidian/app.json`

## Settings that keep it portable

`.obsidian/app.json` sets:

- Markdown links instead of wikilinks, so links still work in GitHub, Claude, Codex and Obsidian.
- Relative link updates when notes move.
- Excluded folders for `node_modules`, `dist`, `shots`, `.npm-cache` and browser profiles.
- New notes default to `docs/` and attachments to `docs/assets/`.

`.obsidian/appearance.json` sets the BuzMag indigo accent and a readable base font.

Obsidian may create `.obsidian/workspace.json` or `.obsidian/cache`; those are user state and ignored by Git.

## Properties and graph

Visible notes use YAML properties:

- `tags` — buzmag, erp, architecture, agent-skill, obsidian
- `status` — active
- `updated` — 2026-11-09

The graph shows standard Markdown links, so the skill, references, architecture and hub form a
connected cluster without plugins. Dataview or other plugins are optional; nothing depends on them.

## Editing rules

- the canonical skill is `skills/buzmag-project/SKILL.md`
- the references are under `skills/buzmag-project/references/`
- `AGENTS.md`, `CLAUDE.md` and the hidden adapters only point to the canonical skill
- after editing the skill or vault notes, run `npm run skill:check`

## Safety

- Do not paste tokens, `.env` values, tenant data or personal information into notes.
- The application remains functional if the vault or skill files are removed; they are documentation
  and agent instructions, not runtime dependencies.
