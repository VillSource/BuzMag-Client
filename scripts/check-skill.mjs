import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

const root = process.cwd();
const canonicalDir = join(root, 'skills', 'buzmag-project');
const canonicalPath = join(canonicalDir, 'SKILL.md');
const digestPath = join(canonicalDir, 'DIGEST.md');
const adapters = [
  { label: 'agents-adapter', file: join(root, '.agents', 'skills', 'buzmag-project', 'SKILL.md') },
  { label: 'claude-adapter', file: join(root, '.claude', 'skills', 'buzmag-project', 'SKILL.md') },
];
const errors = [];

function readFrontmatter(file) {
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
  return { content, name, description };
}

function checkSkill(file, expectedDirName, label) {
  const parsed = readFrontmatter(file);
  if (!parsed) return null;
  const { content, name, description } = parsed;
  if (!name) errors.push(label + ': missing name frontmatter');
  if (!description) errors.push(label + ': missing description frontmatter');
  if (name && name !== expectedDirName) {
    errors.push(label + ': name "' + name + '" must match directory "' + expectedDirName + '"');
  }
  if (name && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    errors.push(label + ': name must be lowercase letters, digits and single hyphens');
  }
  if (name && name.length > 64) errors.push(label + ': name exceeds 64 characters');
  if (description && description.length > 1024) errors.push(label + ': description exceeds 1024 characters');
  if (content.includes('[[B]]') || content.includes('[[F]]')) {
    errors.push(label + ': unresolved placeholder tokens');
  }
  const lines = content.split(/\r?\n/).length;
  if (lines > 500) errors.push(label + ': SKILL.md exceeds 500 lines (' + lines + ')');
  console.log(label + ': ' + (name ?? '?') + ' (' + lines + ' lines, description ' + (description?.length ?? 0) + ' chars)');
  return parsed;
}

const canonical = checkSkill(canonicalPath, basename(canonicalDir), 'canonical');
const adapterResults = adapters.map((entry) =>
  ({ ...entry, parsed: checkSkill(entry.file, 'buzmag-project', entry.label) }),
);

if (canonical?.name) {
  for (const entry of adapterResults) {
    if (entry.parsed?.name && entry.parsed.name !== canonical.name) {
      errors.push(entry.label + ': name must match canonical name');
    }
    if (entry.parsed?.content && !entry.parsed.content.includes('DIGEST.md')) {
      errors.push(entry.label + ': must point to DIGEST.md');
    }
    if (entry.parsed?.content && !entry.parsed.content.includes('SKILL.md')) {
      errors.push(entry.label + ': must point to SKILL.md');
    }
  }
}

if (canonical?.content && !canonical.content.includes('DIGEST.md')) {
  errors.push('canonical SKILL.md must point to DIGEST.md');
}

if (!existsSync(digestPath)) {
  errors.push('Missing DIGEST.md');
} else {
  const digest = readFileSync(digestPath, 'utf8');
  if (digest.length < 500) errors.push('DIGEST.md looks too small');
  if (!digest.includes('SKILL.md')) errors.push('DIGEST.md must point to the full SKILL.md');
  if (!digest.includes('references/')) errors.push('DIGEST.md must point to references/');
}

if (canonical?.content) {
  const referenced = new Set(
    Array.from(canonical.content.matchAll(/references\/([a-z0-9-]+\.md)/g)).map((match) => match[1]),
  );
  for (const file of referenced) {
    if (!existsSync(join(canonicalDir, 'references', file))) {
      errors.push('Missing reference: references/' + file);
    }
  }
  const refDir = join(canonicalDir, 'references');
  if (!existsSync(refDir)) {
    errors.push('Missing references directory');
  } else {
    const files = readdirSync(refDir).filter((entry) => entry.endsWith('.md'));
    for (const file of files) {
      if (statSync(join(refDir, file)).size < 100) errors.push('Reference looks empty: ' + file);
    }
    console.log('references: ' + files.join(', '));
  }
}

const required = [
  'AGENTS.md',
  'CLAUDE.md',
  '.github/copilot-instructions.md',
  'docs/ARCHITECTURE.md',
  'docs/OBSIDIAN.md',
  'BuzMag.md',
  '.obsidian/app.json',
  '.obsidian/appearance.json',
];
for (const file of required) {
  if (!existsSync(join(root, file))) errors.push('Missing file: ' + file);
}

for (const config of ['.obsidian/app.json', '.obsidian/appearance.json']) {
  const path = join(root, config);
  if (existsSync(path)) {
    try {
      JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      errors.push('Invalid JSON: ' + config);
    }
  }
}

// Context budgets: approximate tokens as chars / 4.
const budgets = [
  { label: 'AGENTS.md', file: join(root, 'AGENTS.md'), max: 700 },
  { label: 'CLAUDE.md', file: join(root, 'CLAUDE.md'), max: 250 },
  { label: '.agents adapter', file: adapters[0].file, max: 400 },
  { label: '.claude adapter', file: adapters[1].file, max: 450 },
  { label: 'DIGEST.md', file: digestPath, max: 1800 },
  { label: 'SKILL.md', file: canonicalPath, max: 3200 },
];
console.log('\nContext budget (approx tokens):');
const sizes = {};
for (const budget of budgets) {
  if (!existsSync(budget.file)) continue;
  const text = readFileSync(budget.file, 'utf8');
  const tokens = Math.ceil(text.length / 4);
  sizes[budget.label] = tokens;
  const status = tokens <= budget.max ? 'ok' : 'OVER';
  console.log('  ' + budget.label.padEnd(18) + String(tokens).padStart(5) + ' / ' + String(budget.max).padEnd(5) + status);
  if (tokens > budget.max) {
    errors.push(budget.label + ' exceeds context budget: ' + tokens + ' > ' + budget.max);
  }
}
const defaultPath = (sizes['AGENTS.md'] ?? 0) + (sizes['DIGEST.md'] ?? 0);
console.log('  ' + 'default path'.padEnd(18) + String(defaultPath).padStart(5) + ' / 2600  ' + (defaultPath <= 2600 ? 'ok' : 'OVER'));
if (defaultPath > 2600) errors.push('Default path exceeds 2600 tokens');

const hub = existsSync(join(root, 'BuzMag.md')) ? readFileSync(join(root, 'BuzMag.md'), 'utf8') : '';
if (!hub.includes('DIGEST.md')) errors.push('BuzMag.md hub must link DIGEST.md');
if (!readFileSync(join(root, 'AGENTS.md'), 'utf8').includes('DIGEST.md')) {
  errors.push('AGENTS.md must point to DIGEST.md');
}

if (errors.length > 0) {
  console.error('\nSkill validation failed:');
  for (const error of errors) console.error('- ' + error);
  process.exit(1);
}

console.log('\nSkill validation passed.');
