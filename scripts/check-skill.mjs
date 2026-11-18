import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const root = process.cwd();
const errors = [];

const SKILL_NAMES = ['buzmag-project', 'buzmag-kubb-data', 'buzmag-ui-module'];

function approxTokens(text) {
  return Math.ceil(text.length / 4);
}

function readFrontmatter(file, requireNameDesc = true) {
  if (!existsSync(file)) {
    errors.push('Missing file: ' + file);
    return null;
  }
  const content = readFileSync(file, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) {
    errors.push('No YAML frontmatter: ' + file);
    return { content, name: null, description: null };
  }
  const body = match[1];
  const name = body.match(/^name:\s*(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '') ?? null;
  const description = body.match(/^description:\s*(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '') ?? null;
  if (requireNameDesc) {
    if (!name) errors.push(file + ': missing name frontmatter');
    if (!description) errors.push(file + ': missing description frontmatter');
  }
  return { content, name, description };
}

function checkSkill(file, expectedDirName, label) {
  const parsed = readFrontmatter(file, true);
  if (!parsed) return null;
  const { content, name, description } = parsed;
  if (name && name !== expectedDirName) {
    errors.push(`${label}: name "${name}" must match directory "${expectedDirName}"`);
  }
  if (name && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    errors.push(`${label}: name must be lowercase letters, digits and single hyphens`);
  }
  if (name && name.length > 64) errors.push(`${label}: name exceeds 64 characters`);
  if (description && description.length > 1024) errors.push(`${label}: description exceeds 1024 characters`);
  if (content.includes('[[B]]') || content.includes('[[F]]')) {
    errors.push(`${label}: unresolved placeholder tokens`);
  }
  const lines = content.split(/\r?\n/).length;
  if (lines > 500) errors.push(`${label}: SKILL.md exceeds 500 lines (${lines})`);
  console.log(`${label}: ${name ?? '?'} (${lines} lines, desc ${description?.length ?? 0} chars)`);
  return parsed;
}

function checkMarkdownLinks(relPath) {
  const absPath = join(root, relPath);
  if (!existsSync(absPath)) return;
  const raw = readFileSync(absPath, 'utf8');
  // Strip fenced code blocks and inline code so example syntax is ignored.
  const stripped = raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]+`/g, '');
  const baseDir = dirname(absPath);
  const linkRegex = /!?\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(stripped)) !== null) {
    const targetRaw = match[1].trim().split(/\s+/)[0];
    if (!targetRaw || /^(https?:|mailto:|#)/i.test(targetRaw)) continue;
    const cleanTarget = targetRaw.split('#')[0];
    if (!cleanTarget) continue;
    const resolved = resolve(baseDir, cleanTarget);
    if (!existsSync(resolved)) {
      errors.push(`Broken link in ${relPath}: (${targetRaw}) -> missing ${resolved}`);
    }
  }
}

const budgets = [
  { label: 'AGENTS.md', file: join(root, 'AGENTS.md'), max: 700 },
  { label: 'CLAUDE.md', file: join(root, 'CLAUDE.md'), max: 250 },
  { label: 'DIGEST.md', file: join(root, 'skills', 'buzmag-project', 'DIGEST.md'), max: 1800 },
  { label: 'MEMORY.md', file: join(root, 'docs', 'memory', 'MEMORY.md'), max: 2000 },
];

for (const skillName of SKILL_NAMES) {
  const canonicalDir = join(root, 'skills', skillName);
  const canonicalPath = join(canonicalDir, 'SKILL.md');
  const agentsAdapter = join(root, '.agents', 'skills', skillName, 'SKILL.md');
  const claudeAdapter = join(root, '.claude', 'skills', skillName, 'SKILL.md');

  const canonical = checkSkill(canonicalPath, basename(canonicalDir), `canonical:${skillName}`);
  const agentsParsed = checkSkill(agentsAdapter, skillName, `agents:${skillName}`);
  const claudeParsed = checkSkill(claudeAdapter, skillName, `claude:${skillName}`);

  for (const [label, parsed] of [
    [`agents:${skillName}`, agentsParsed],
    [`claude:${skillName}`, claudeParsed],
  ]) {
    if (canonical?.name && parsed?.name && parsed.name !== canonical.name) {
      errors.push(`${label}: name must match canonical name`);
    }
    if (parsed?.content && !parsed.content.includes(`skills/${skillName}`)) {
      errors.push(`${label}: must reference skills/${skillName}`);
    }
    if (skillName === 'buzmag-project' && parsed?.content && !parsed.content.includes('DIGEST.md')) {
      errors.push(`${label}: must point to DIGEST.md`);
    }
  }

  budgets.push({ label: `skill:${skillName}`, file: canonicalPath, max: 3200 });
  budgets.push({ label: `ag:${skillName}`, file: agentsAdapter, max: 400 });
  budgets.push({ label: `cl:${skillName}`, file: claudeAdapter, max: 400 });
}

// Check buzmag-project specific structure & references
const projectDir = join(root, 'skills', 'buzmag-project');
const projectSkill = readFileSync(join(projectDir, 'SKILL.md'), 'utf8');
const digestPath = join(projectDir, 'DIGEST.md');

if (!projectSkill.includes('DIGEST.md')) {
  errors.push('canonical buzmag-project SKILL.md must point to DIGEST.md');
}

if (!existsSync(digestPath)) {
  errors.push('Missing DIGEST.md');
} else {
  const digest = readFileSync(digestPath, 'utf8');
  if (digest.length < 500) errors.push('DIGEST.md looks too small');
  if (!digest.includes('SKILL.md')) errors.push('DIGEST.md must point to SKILL.md');
  if (!digest.includes('references/')) errors.push('DIGEST.md must point to references/');
}

const refDir = join(projectDir, 'references');
if (!existsSync(refDir)) {
  errors.push('Missing references directory in skills/buzmag-project');
} else {
  const refFiles = readdirSync(refDir).filter((entry) => entry.endsWith('.md'));
  for (const file of refFiles) {
    if (statSync(join(refDir, file)).size < 100) errors.push('Reference looks empty: ' + file);
  }
  const referenced = Array.from(projectSkill.matchAll(/references\/([a-z0-9-]+\.md)/g)).map((m) => m[1]);
  for (const file of referenced) {
    if (!existsSync(join(refDir, file))) errors.push('Missing reference: references/' + file);
  }
  console.log('references: ' + refFiles.join(', '));
}

// Validate required repo & Obsidian/memory files
const requiredFiles = [
  'AGENTS.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md',
  '.agents/skills.json',
  'docs/ARCHITECTURE.md',
  'docs/OBSIDIAN.md',
  'docs/memory/MEMORY.md',
  'docs/memory/DECISIONS.md',
  'docs/memory/LEARNINGS.md',
  'BuzMag.md',
  'README.md',
  '.obsidian/app.json',
  '.obsidian/appearance.json',
  '.obsidian/graph.json',
];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) errors.push('Missing file: ' + file);
}

// Validate JSON configs
for (const config of [
  '.agents/skills.json',
  '.obsidian/app.json',
  '.obsidian/appearance.json',
  '.obsidian/graph.json',
]) {
  const abs = join(root, config);
  if (!existsSync(abs)) continue;
  try {
    const data = JSON.parse(readFileSync(abs, 'utf8'));
    if (config === '.agents/skills.json') {
      const hasSkillsEntry = Array.isArray(data.entries) && data.entries.some((e) => e.path === 'skills');
      if (!hasSkillsEntry) errors.push('.agents/skills.json must declare { "path": "skills" } in entries');
    }
  } catch {
    errors.push('Invalid JSON: ' + config);
  }
}

// Validate Obsidian frontmatter on visible memory/hub notes
for (const note of [
  'BuzMag.md',
  'docs/OBSIDIAN.md',
  'skills/buzmag-project/DIGEST.md',
  'docs/memory/MEMORY.md',
  'docs/memory/DECISIONS.md',
  'docs/memory/LEARNINGS.md',
]) {
  readFrontmatter(join(root, note), false);
}

// Check relative markdown links across hub, memory, and skills
for (const mdFile of [
  'BuzMag.md',
  'README.md',
  'docs/OBSIDIAN.md',
  'docs/ARCHITECTURE.md',
  'docs/memory/MEMORY.md',
  'docs/memory/DECISIONS.md',
  'docs/memory/LEARNINGS.md',
  'skills/buzmag-project/DIGEST.md',
  'skills/buzmag-project/SKILL.md',
  'skills/buzmag-project/references/repo-map.md',
  'skills/buzmag-project/references/contracts-and-state.md',
  'skills/buzmag-project/references/recipes.md',
  'skills/buzmag-project/references/verification.md',
  'skills/buzmag-kubb-data/SKILL.md',
  'skills/buzmag-ui-module/SKILL.md',
]) {
  checkMarkdownLinks(mdFile);
}

// Context budgets
console.log('\nContext budget (approx tokens):');
const sizes = {};
for (const budget of budgets) {
  if (!existsSync(budget.file)) continue;
  const tokens = approxTokens(readFileSync(budget.file, 'utf8'));
  sizes[budget.label] = tokens;
  const status = tokens <= budget.max ? 'ok' : 'OVER';
  console.log(`  ${budget.label.padEnd(22)} ${String(tokens).padStart(5)} / ${String(budget.max).padEnd(5)} ${status}`);
  if (tokens > budget.max) {
    errors.push(`${budget.label} exceeds context budget: ${tokens} > ${budget.max}`);
  }
}

const defaultPath = (sizes['AGENTS.md'] ?? 0) + (sizes['DIGEST.md'] ?? 0);
console.log(`  ${'default path'.padEnd(22)} ${String(defaultPath).padStart(5)} / 2600  ${defaultPath <= 2600 ? 'ok' : 'OVER'}`);
if (defaultPath > 2600) errors.push('Default path (AGENTS + DIGEST) exceeds 2600 tokens');

const hub = existsSync(join(root, 'BuzMag.md')) ? readFileSync(join(root, 'BuzMag.md'), 'utf8') : '';
if (!hub.includes('DIGEST.md') || !hub.includes('MEMORY.md')) {
  errors.push('BuzMag.md hub must link DIGEST.md and docs/memory/MEMORY.md');
}
const agentsTxt = existsSync(join(root, 'AGENTS.md')) ? readFileSync(join(root, 'AGENTS.md'), 'utf8') : '';
if (!agentsTxt.includes('DIGEST.md') || !agentsTxt.includes('MEMORY.md')) {
  errors.push('AGENTS.md must point to DIGEST.md and docs/memory/MEMORY.md');
}

if (errors.length > 0) {
  console.error('\nSkill & memory validation failed:');
  for (const error of errors) console.error('- ' + error);
  process.exit(1);
}

console.log('\nSkill & memory validation passed.');
