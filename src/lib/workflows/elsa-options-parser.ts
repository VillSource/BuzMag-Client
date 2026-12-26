import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

const VALUE_KEYS = ["value", "Value", "id", "Id", "name", "Name", "key", "Key"]
const LABEL_KEYS = [
  "text",
  "Text",
  "label",
  "Label",
  "displayName",
  "DisplayName",
  "title",
  "Title",
]

const PRIORITY_KEYS = [
  "staticItems",
  "selectList",
  "SelectList",
  "items",
  "Items",
  "options",
  "Options",
  "values",
  "Values",
  "dropdown",
  "drop-down",
  "dropDown",
  "DropDown",
  "radio-list",
  "radiolist",
  "radioList",
  "RadioList",
  "check-list",
  "checklist",
  "checkList",
  "CheckList",
  "dropdownProperties",
  "uiHandler",
  "uiHintHandler",
  "data",
  "Data",
  "result",
  "Result",
  "props",
]

const MAX_DEPTH = 6

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function firstStringProp(
  record: Record<string, unknown>,
  keys: string[]
): string {
  for (const key of keys) {
    const val = record[key]
    if (
      typeof val === "string" ||
      typeof val === "number" ||
      typeof val === "boolean"
    ) {
      const str = String(val).trim()
      if (str) return str
    }
  }
  return ""
}

function parseSingleOptionItem(item: unknown): SelectOptionItem | null {
  if (typeof item === "string" || typeof item === "number") {
    const str = String(item).trim()
    return str ? { label: str, value: str } : null
  }
  if (!isRecord(item)) return null
  const value = firstStringProp(item, VALUE_KEYS)
  if (!value) return null
  const label = firstStringProp(item, LABEL_KEYS) || value
  return { label, value }
}

function mapOptions(items: unknown[]): SelectOptionItem[] {
  return items.flatMap((entry) => {
    const parsed = parseSingleOptionItem(entry)
    return parsed ? [parsed] : []
  })
}

function searchPriorityKeys(
  record: Record<string, unknown>,
  depth: number,
  seen: WeakSet<object>,
  allowArbitraryArrays: boolean
): SelectOptionItem[] {
  for (const key of PRIORITY_KEYS) {
    if (!(key in record) || record[key] === undefined) continue
    const found = extractOptionsRecursive(
      record[key],
      depth + 1,
      seen,
      allowArbitraryArrays
    )
    if (found.length > 0) return found
  }
  return []
}

function searchNestedObjects(
  record: Record<string, unknown>,
  depth: number,
  seen: WeakSet<object>,
  allowArbitraryArrays: boolean
): SelectOptionItem[] {
  for (const val of Object.values(record)) {
    const canDescend = isRecord(val) || (allowArbitraryArrays && Array.isArray(val))
    if (!canDescend) continue
    const found = extractOptionsRecursive(val, depth + 1, seen, allowArbitraryArrays)
    if (found.length > 0) return found
  }
  return []
}

function extractOptionsRecursive(
  raw: unknown,
  depth: number,
  seen: WeakSet<object>,
  allowArbitraryArrays: boolean
): SelectOptionItem[] {
  if (depth > MAX_DEPTH || raw === null || raw === undefined) return []
  if (Array.isArray(raw)) {
    return mapOptions(raw)
  }
  if (!isRecord(raw) || seen.has(raw)) return []
  seen.add(raw)

  const fromPriority = searchPriorityKeys(raw, depth, seen, allowArbitraryArrays)
  if (fromPriority.length > 0) return fromPriority
  return searchNestedObjects(raw, depth, seen, allowArbitraryArrays)
}

export function hasRefreshUiSpec(descriptor: InputDescriptor): boolean {
  const specs = descriptor.uiSpecifications
  if (!isRecord(specs)) return false
  if (specs.refresh === true) return true
  for (const val of Object.values(specs)) {
    if (isRecord(val) && val.refresh === true) return true
  }
  return false
}

export function parsePropertyOptionsFromResponse(
  raw: unknown,
  fallbackItems: unknown[]
): SelectOptionItem[] {
  const extracted = extractOptionsRecursive(raw, 0, new WeakSet(), true)
  if (extracted.length > 0) return extracted
  return mapOptions(fallbackItems)
}

export function extractStaticUiOptionsFromDescriptor(
  descriptor: InputDescriptor
): SelectOptionItem[] {
  return extractOptionsRecursive(
    descriptor.uiSpecifications,
    0,
    new WeakSet(),
    false
  )
}
