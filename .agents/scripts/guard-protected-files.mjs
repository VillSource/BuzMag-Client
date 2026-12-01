const PROTECTED_RULES = [
  {
    pattern: /(^|\/)src\/components\/ui(\/|$)/i,
    reason:
      "Blocked: Never modify shadcn/ui primitives in src/components/ui/**. Compose or wrap them in src/components/<feature>/ instead.",
  },
  {
    pattern: /(^|\/)src\/(api\/generated|gen)(\/|$)/i,
    reason:
      "Blocked: Never modify Kubb-generated API files in src/api/generated/** or src/gen/**. Customize transport in src/api/client.ts, parse in src/lib/<feature>/, or regenerate with `pnpm api:generate`.",
  },
  {
    pattern: /(^|\/)(src\/routeTree\.gen\.ts|[^/]+\.(gen|generated)\.tsx?)$/i,
    reason:
      "Blocked: Never modify auto-generated *.gen.ts(x) or *.generated.ts(x) files (including src/routeTree.gen.ts). Edit source routes or OpenAPI specs and regenerate instead.",
  },
]

function extractTargetPath(payload) {
  const args = payload?.toolCall?.args
  if (!args || typeof args !== "object") {
    return ""
  }
  const candidate = args.Path ?? args.TargetFile ?? args.path ?? args.file_path
  return typeof candidate === "string" ? candidate.replaceAll("\\", "/") : ""
}

function findProtectionViolation(normalizedPath) {
  if (!normalizedPath) {
    return null
  }
  return PROTECTED_RULES.find((rule) => rule.pattern.test(normalizedPath)) ?? null
}

async function readStdin() {
  const chunks = []
  for await (const chunk of process.stdin) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString("utf8").trim()
}

async function main() {
  const raw = await readStdin()
  if (!raw) {
    process.stdout.write(JSON.stringify({ decision: "allow" }))
    return
  }

  let payload = null
  try {
    payload = JSON.parse(raw)
  } catch {
    process.stdout.write(JSON.stringify({ decision: "allow" }))
    return
  }

  const targetPath = extractTargetPath(payload)
  const violation = findProtectionViolation(targetPath)

  if (violation) {
    process.stdout.write(
      JSON.stringify({ decision: "deny", reason: violation.reason })
    )
    return
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }))
}

await main()
