import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { mergeSyntheticContainerDescriptors } from "@/lib/workflows/elsa-sequence-helpers"
import type {
  PagedWorkflowDefinitions,
  SelectOptionItem,
  WorkflowLabelModel,
} from "@/lib/workflows/workflow-types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function extractItemsArray<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) {
    return raw as T[]
  }
  if (!isRecord(raw)) {
    return []
  }
  const candidate =
    raw.items ?? raw.descriptors ?? raw.definitions ?? raw.versions ?? raw.data
  return Array.isArray(candidate) ? (candidate as T[]) : []
}

export function toSafeNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return fallback
}

export function parseActivityDescriptors(raw: unknown): ActivityDescriptor[] {
  const items = extractItemsArray<ActivityDescriptor>(raw).filter((item) =>
    Boolean(item.typeName)
  )
  return mergeSyntheticContainerDescriptors(items)
}

function descriptorSortTitle(desc: ActivityDescriptor): string {
  return desc.displayName || desc.name || desc.typeName || ""
}

export function groupDescriptorsByCategory(
  descriptors: ActivityDescriptor[]
): Array<{ category: string; items: ActivityDescriptor[] }> {
  const map = new Map<string, ActivityDescriptor[]>()
  for (const desc of descriptors) {
    if (desc.isBrowsable === false) {
      continue
    }
    const category = (desc.category || "General").trim()
    const bucket = map.get(category) ?? []
    bucket.push(desc)
    map.set(category, bucket)
  }

  return [...map.entries()]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([category, items]) => ({
      category,
      items: items.toSorted((a, b) =>
        descriptorSortTitle(a).localeCompare(descriptorSortTitle(b))
      ),
    }))
}

const FALLBACK_EXPRESSIONS: ExpressionDescriptorModel[] = [
  { type: "Literal", displayName: "Literal", isSerializable: true, isBrowsable: true, properties: {} },
  { type: "JavaScript", displayName: "JavaScript", isSerializable: true, isBrowsable: true, properties: {} },
  { type: "Liquid", displayName: "Liquid", isSerializable: true, isBrowsable: true, properties: {} },
  { type: "Object", displayName: "JSON / Object", isSerializable: true, isBrowsable: true, properties: {} },
]

export function parseExpressionDescriptors(
  raw: unknown
): ExpressionDescriptorModel[] {
  const items = extractItemsArray<ExpressionDescriptorModel>(raw).filter(
    (item) => Boolean(item.type) && item.isBrowsable !== false
  )
  return items.length > 0 ? items : FALLBACK_EXPRESSIONS
}

export function parseStrategyOptions(raw: unknown): SelectOptionItem[] {
  const list = extractItemsArray<Record<string, unknown>>(raw)
  return list
    .map((entry) => {
      const value = String(
        entry.typeName ?? entry.name ?? entry.id ?? entry.value ?? ""
      ).trim()
      const label = String(
        entry.displayName ?? entry.name ?? entry.label ?? value
      ).trim()
      const description =
        typeof entry.description === "string" ? entry.description : undefined
      return { value, label, description }
    })
    .filter((opt) => opt.value !== "")
}

function firstStringProp(
  record: Record<string, unknown>,
  keys: string[]
): string {
  for (const key of keys) {
    const val = record[key]
    if (val !== undefined && val !== null) {
      const str = String(val).trim()
      if (str) return str
    }
  }
  return ""
}

function parseSingleOptionItem(item: unknown): SelectOptionItem | null {
  if (typeof item === "string" || typeof item === "number") {
    return { label: String(item), value: String(item) }
  }
  if (!isRecord(item)) {
    return null
  }
  const value = firstStringProp(item, ["value", "id", "name"])
  if (!value) {
    return null
  }
  const label =
    firstStringProp(item, ["text", "label", "displayName"]) || value
  return { label, value }
}

export function parsePropertyOptions(raw: unknown): SelectOptionItem[] {
  const source = extractItemsArray<unknown>(raw)
  return source.flatMap((item) => {
    const parsed = parseSingleOptionItem(item)
    return parsed ? [parsed] : []
  })
}

export function extractStaticUiOptions(
  descriptor: InputDescriptor
): SelectOptionItem[] {
  const specs = descriptor.uiSpecifications
  if (!isRecord(specs)) {
    return []
  }
  const props = isRecord(specs.props) ? specs.props : specs
  const rawOptions =
    props.options ?? props.items ?? specs.dropdownProperties ?? specs.options
  const items = isRecord(rawOptions)
    ? (rawOptions.staticItems ?? rawOptions.items)
    : rawOptions
  if (!Array.isArray(items)) {
    return []
  }
  return items.flatMap((entry) => {
    const parsed = parseSingleOptionItem(entry)
    return parsed ? [parsed] : []
  })
}

export function parsePagedDefinitions(raw: unknown): PagedWorkflowDefinitions {
  const items = extractItemsArray<LinkedWorkflowDefinitionSummary>(raw)
  const totalCount = isRecord(raw)
    ? toSafeNumber(raw.totalCount ?? raw.count, items.length)
    : items.length
  return { items, totalCount }
}

export function parseWorkflowDefinitionModel(
  raw: unknown
): LinkedWorkflowDefinitionModel | null {
  if (!isRecord(raw)) {
    return null
  }
  if (isRecord(raw.model)) {
    return raw.model as unknown as LinkedWorkflowDefinitionModel
  }
  if ("definitionId" in raw || "root" in raw || "id" in raw) {
    return raw as unknown as LinkedWorkflowDefinitionModel
  }
  return null
}

export function parseWorkflowLabels(raw: unknown): WorkflowLabelModel[] {
  const items = extractItemsArray<Record<string, unknown>>(raw)
  return items
    .map((item) => ({
      id: String(item.id ?? ""),
      name: String(item.name ?? "Untitled"),
      description: typeof item.description === "string" ? item.description : "",
      color:
        typeof item.color === "string" && item.color ? item.color : "#3b82f6",
    }))
    .filter((label) => label.id !== "")
}

export function parseDefinitionLabelIds(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((entry) =>
        isRecord(entry) ? String(entry.labelId ?? entry.id ?? "") : String(entry)
      )
      .filter(Boolean)
  }
  if (isRecord(raw)) {
    const list = raw.items ?? raw.labelIds ?? raw.labels
    if (Array.isArray(list)) {
      return parseDefinitionLabelIds(list)
    }
  }
  return []
}

function extractValidationSummary(errors: unknown): string | null {
  if (!isRecord(errors)) return null
  for (const val of Object.values(errors)) {
    if (Array.isArray(val) && typeof val[0] === "string" && val[0].trim()) return val[0]
    if (typeof val === "string" && val.trim()) return val
  }
  return null
}

function readErrorRecordDetail(error: Record<string, unknown>): string | null {
  const data = isRecord(error.data) ? error.data : error
  const text = firstStringProp(data, ["detail", "title", "message", "error"])
  if (text) return text
  const validation = extractValidationSummary(data.errors)
  if (validation) return validation
  return typeof error.statusText === "string" && error.statusText.trim()
    ? error.statusText
    : null
}

export function formatWorkflowError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message
  if (isRecord(error)) {
    return readErrorRecordDetail(error) ?? fallback
  }
  return fallback
}
