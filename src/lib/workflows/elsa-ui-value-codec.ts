import type { UiHintKind } from "@/lib/workflows/elsa-ui-hints"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

function parseJsonStringArray(text: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(text)
    return Array.isArray(parsed)
      ? parsed.map(String).filter(Boolean)
      : null
  } catch {
    return null
  }
}

export function normalizeStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).filter(Boolean)
  }
  if (typeof value !== "string") return []
  const trimmed = value.trim()
  if (!trimmed) return []
  if (trimmed.startsWith("[")) {
    return parseJsonStringArray(trimmed) ?? []
  }
  return trimmed
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

export function normalizeDateInputValue(
  value: unknown,
  kind: "date-picker" | "datetime-picker"
): string {
  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    typeof value !== "boolean"
  ) {
    return ""
  }
  const raw = String(value).trim()
  if (!raw) return ""
  if (kind === "date-picker") {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw)
    return match ? match[1] : raw
  }
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(raw)
  return match ? match[1] : raw
}

export function normalizeDropdownValue(
  value: unknown,
  options: SelectOptionItem[]
): string | null {
  if (
    typeof value !== "string" &&
    typeof value !== "number" &&
    typeof value !== "boolean"
  ) {
    return null
  }
  const raw = String(value)
  if (!raw) return null
  const exact = options.find((opt) => opt.value === raw)
  if (exact) return exact.value
  const lower = raw.toLowerCase()
  const ci = options.find((opt) => opt.value.toLowerCase() === lower)
  return ci ? ci.value : raw
}

export function resolveOptionLabel(
  value: string | null,
  options: SelectOptionItem[]
): string | null {
  if (!value) return null
  return options.find((opt) => opt.value === value)?.label ?? value
}

export function normalizeVariableRefId(
  value: unknown,
  memoryReferenceId: string
): string {
  if (memoryReferenceId) return memoryReferenceId
  if (typeof value === "string") return value.trim()
  if (typeof value === "object" && value !== null) {
    const rec = value as Record<string, unknown>
    if (typeof rec.id === "string" && rec.id) return rec.id
    if (typeof rec.name === "string" && rec.name) return rec.name
  }
  return ""
}

function tryParseJsonValue(raw: string): unknown {
  const trimmed = raw.trim()
  if (!trimmed) return raw
  try {
    return JSON.parse(trimmed)
  } catch {
    return raw
  }
}

function shouldParseJsonString(
  uiHintKind: UiHintKind,
  syntax: string,
  previousValue: unknown
): boolean {
  const lowerSyntax = syntax.toLowerCase()
  if (lowerSyntax === "object" || lowerSyntax === "json") return true
  return (
    uiHintKind === "json-editor" &&
    typeof previousValue === "object" &&
    previousValue !== null
  )
}

function coerceEnumNumber(
  nextValue: unknown,
  uiHintKind: UiHintKind,
  previousValue: unknown
): unknown {
  const isChoice = uiHintKind === "drop-down" || uiHintKind === "radio-list"
  if (!isChoice || typeof previousValue !== "number") return nextValue
  if (typeof nextValue !== "string" || !nextValue.trim()) return nextValue
  const num = Number(nextValue)
  return Number.isFinite(num) ? num : nextValue
}

export function coerceUiHintOutputValue(
  nextValue: unknown,
  ctx: {
    uiHintKind: UiHintKind
    syntax: string
    previousValue: unknown
  }
): unknown {
  if (
    typeof nextValue === "string" &&
    shouldParseJsonString(ctx.uiHintKind, ctx.syntax, ctx.previousValue)
  ) {
    return tryParseJsonValue(nextValue)
  }
  if (ctx.uiHintKind === "number" && nextValue === "") {
    return null
  }
  return coerceEnumNumber(nextValue, ctx.uiHintKind, ctx.previousValue)
}
