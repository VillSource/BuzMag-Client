import { mkdir, readdir, writeFile } from "node:fs/promises"
import path from "node:path"

const ROOT = process.cwd()
const SRC_DIR = path.join(ROOT, "src")
const OUTPUT_PATH = path.join(ROOT, ".agents/memory/codebase-map.md")

async function safeReadDir(dirPath) {
  try {
    const entries = await readdir(dirPath, { withFileTypes: true })
    return entries.filter((entry) => !entry.isFile() || !/\.test\.tsx?$/.test(entry.name))
  } catch {
    return []
  }
}

function toPosix(filePath) {
  return filePath.split(path.sep).join("/")
}

function stripExt(fileName) {
  return fileName.replace(/\.(tsx?|mjs|cjs)$/, "")
}

async function listFilesRecursive(dirPath, baseDir = dirPath) {
  const entries = await safeReadDir(dirPath)
  const sorted = entries.toSorted((a, b) => a.name.localeCompare(b.name))

  const chunks = await Promise.all(
    sorted.map((entry) => {
      const fullPath = path.join(dirPath, entry.name)
      if (entry.isDirectory()) {
        return listFilesRecursive(fullPath, baseDir)
      }
      if (entry.isFile()) {
        return [toPosix(path.relative(baseDir, fullPath))]
      }
      return []
    })
  )

  return chunks.flat()
}

async function listSubdirectories(dirPath) {
  const entries = await safeReadDir(dirPath)
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted((a, b) => a.localeCompare(b))
}

async function listFileNames(dirPath) {
  const entries = await safeReadDir(dirPath)
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => stripExt(entry.name))
    .toSorted((a, b) => a.localeCompare(b))
}

async function formatComponentFeatures() {
  const componentsDir = path.join(SRC_DIR, "components")
  const subdirs = (await listSubdirectories(componentsDir)).filter((name) => name !== "ui")

  return Promise.all(
    subdirs.map(async (feature) => {
      const files = await listFilesRecursive(path.join(componentsDir, feature))
      const names = files.map((file) => stripExt(file))
      return `- **\`src/components/${feature}/\`** (${names.length}): ${names.join(", ")}`
    })
  )
}

async function formatLibGroups() {
  const libDir = path.join(SRC_DIR, "lib")
  const [rootFiles, subdirs] = await Promise.all([
    listFileNames(libDir),
    listSubdirectories(libDir),
  ])

  const groupLines = await Promise.all(
    subdirs.map(async (group) => {
      const files = await listFileNames(path.join(libDir, group))
      return `- **\`src/lib/${group}/\`** (${files.length}): ${files.join(", ")}`
    })
  )

  return [`- **Root utilities**: ${rootFiles.join(", ")}`, ...groupLines]
}

function buildMarkdown(sections) {
  return [
    "# BuzMag-Client Codebase & API Map",
    "",
    "> Auto-generated deterministically by `pnpm ai:map` (`scripts/generate-ai-map.mjs`).",
    "> Read this index first instead of crawling `src/`, `src/components/ui/`, or `src/api/generated/`.",
    "",
    "## Core Entry Points & Provider Tree",
    "- **Bootstrap**: `src/main.tsx` -> `src/App.tsx` (`QueryClientProvider` -> `ThemeProvider` -> `TooltipProvider` -> `Toaster` -> `AuthProvider` -> `AuthGate` -> `RealtimeProvider` -> `RouterProvider`)",
    "- **API Client Wrapper**: `src/api/client.ts` (injects OIDC bearer token via `@/lib/auth` into Kubb client)",
    "- **Generated (DO NOT EDIT)**: `src/routeTree.gen.ts`, `src/api/generated/**`, `src/components/ui/**`",
    "",
    `## Routes (\`src/routes/\` — ${sections.routes.length} files, keep thin)`,
    sections.routes.map((route) => `- \`src/routes/${route}\``).join("\n"),
    "",
    "## Feature Components (`src/components/<feature>/`)",
    ...sections.componentFeatures,
    "",
    `## Custom Hooks (\`src/hooks/\` — ${sections.hooks.length} files)`,
    sections.hooks.map((hook) => `\`${hook}\``).join(", "),
    "",
    "## Domain Libraries (`src/lib/`)",
    ...sections.libGroups,
    "",
    `## Adapters (\`src/adapters/\` — ${sections.adapters.length} files)`,
    sections.adapters.map((adapter) => `\`${adapter}\``).join(", "),
    "",
    `## UI Primitives (\`src/components/ui/\` — ${sections.uiPrimitives.length} files, DO NOT EDIT)`,
    sections.uiPrimitives.map((name) => `\`${name}\``).join(", "),
    "",
    `## Kubb Generated API Tag Groups (\`src/api/generated/\` — ${sections.apiTags.length} tags, DO NOT EDIT)`,
    "- **Import pattern**: Hooks `@/api/generated/hooks/<tag>`, Fetch clients `@/api/generated/clients/<tag>`, Types `@/api/generated/types/...`, Zod `@/api/generated/zod/...`",
    `- **Tags**: ${sections.apiTags.map((tag) => "`" + tag + "`").join(", ")}`,
    "",
  ].join("\n")
}

async function main() {
  const [routes, componentFeatures, hooks, libGroups, adapters, uiPrimitives, apiTags] =
    await Promise.all([
      listFilesRecursive(path.join(SRC_DIR, "routes")),
      formatComponentFeatures(),
      listFileNames(path.join(SRC_DIR, "hooks")),
      formatLibGroups(),
      listFileNames(path.join(SRC_DIR, "adapters")),
      listFileNames(path.join(SRC_DIR, "components/ui")),
      listSubdirectories(path.join(SRC_DIR, "api/generated/hooks")),
    ])

  const content = buildMarkdown({
    routes,
    componentFeatures,
    hooks,
    libGroups,
    adapters,
    uiPrimitives,
    apiTags,
  })

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true })
  await writeFile(OUTPUT_PATH, content, "utf8")
  process.stdout.write(
    `Updated .agents/memory/codebase-map.md (${routes.length} routes, ${hooks.length} hooks, ${uiPrimitives.length} ui primitives, ${apiTags.length} API tags).\n`
  )
}

await main()
