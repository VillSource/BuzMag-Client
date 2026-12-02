import type { PermissionCatalogEntryDto } from "@/api/generated/types/PermissionCatalogEntryDto"

export interface PermissionResourceGroup {
  resource: string
  entries: PermissionCatalogEntryDto[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function firstStringFromArray(value: unknown): string | null {
  return Array.isArray(value) && typeof value[0] === "string" ? value[0] : null
}

function extractErrorsField(errors: unknown): string | null {
  if (!isRecord(errors)) {
    return null
  }
  const firstList = Object.values(errors).find(Array.isArray)
  return firstStringFromArray(firstList)
}

function extractRecordError(payload: unknown): string | null {
  if (!isRecord(payload)) {
    return null
  }
  const message = payload.detail ?? payload.title ?? payload.message
  if (typeof message === "string" && message.trim().length > 0) {
    return message
  }
  return firstStringFromArray(payload.messages) ?? extractErrorsField(payload.errors)
}

export function formatIdentityError(error: unknown, fallback: string): string {
  if (isRecord(error) && "data" in error) {
    const nested = extractRecordError(error.data)
    if (nested) {
      return nested
    }
  }
  const direct = extractRecordError(error)
  if (direct) {
    return direct
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }
  return fallback
}

export function groupPermissionsByResource(
  entries: PermissionCatalogEntryDto[],
  search: string
): PermissionResourceGroup[] {
  const term = search.trim().toLowerCase()
  const filtered = term
    ? entries.filter((entry) =>
        `${entry.name} ${entry.resource} ${entry.action} ${entry.description}`
          .toLowerCase()
          .includes(term)
      )
    : entries

  const grouped = new Map<string, PermissionCatalogEntryDto[]>()
  for (const entry of filtered) {
    const resource = entry.resource || "General"
    const list = grouped.get(resource) ?? []
    list.push(entry)
    grouped.set(resource, list)
  }

  return Array.from(grouped.entries())
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([resource, list]) => ({ resource, entries: list }))
}
