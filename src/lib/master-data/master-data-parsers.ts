import type { SeedMasterDataResultDto } from "@/api/generated/types/SeedMasterDataResultDto"
import { toast } from "@/components/ui/toast"

export interface MasterDataPageMeta {
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

function toSafeInt(
  value: number | string | undefined,
  fallback: number,
  min = 0
): number {
  const num = Number(value)
  return Number.isFinite(num) && num >= min ? num : fallback
}

export function parseMasterDataPage<T>(
  data:
    | {
        items?: T[]
        pageNumber?: number | string
        pageSize?: number | string
        totalCount?: number | string
        totalPages?: number | string
        hasNext?: boolean
        hasPrevious?: boolean
      }
    | undefined,
  fallbackPage = 1,
  fallbackSize = 20
): { items: T[]; meta: MasterDataPageMeta } {
  const safe = data ?? {}
  const items = safe.items ?? []
  const pageNumber = toSafeInt(safe.pageNumber, fallbackPage, 1)
  const pageSize = toSafeInt(safe.pageSize, fallbackSize, 1)
  const totalCount = toSafeInt(safe.totalCount, items.length, 0)
  const defaultPages = totalCount > 0 ? Math.ceil(totalCount / pageSize) : 0
  const totalPages = toSafeInt(safe.totalPages, defaultPages, 0)

  return {
    items,
    meta: {
      pageNumber,
      pageSize,
      totalCount,
      totalPages,
      hasNext: Boolean(safe.hasNext),
      hasPrevious: Boolean(safe.hasPrevious),
    },
  }
}

function pickNestedError(record: Record<string, unknown>): string | null {
  if (record.errors && typeof record.errors === "object") {
    const first = Object.values(record.errors as Record<string, unknown>).find(
      Array.isArray
    )
    if (Array.isArray(first) && typeof first[0] === "string") {
      return first[0]
    }
  }
  const candidates = [record.detail, record.title, record.message]
  return (
    candidates.find(
      (c): c is string => typeof c === "string" && c.trim().length > 0
    ) ?? null
  )
}

export function extractMasterDataError(
  error: unknown,
  fallback = "An unexpected error occurred."
): string {
  if (typeof error === "string" && error.trim()) {
    return error
  }
  if (!error || typeof error !== "object") {
    return fallback
  }
  const err = error as Record<string, unknown>
  if (err.data && typeof err.data === "object") {
    const nested = pickNestedError(err.data as Record<string, unknown>)
    if (nested) {
      return nested
    }
  }
  return pickNestedError(err) ?? fallback
}

export function notifyMasterDataSuccess(title: string, description?: string) {
  toast.add({ type: "success", title, description })
}

export function notifyMasterDataError(
  title: string,
  error: unknown,
  fallback: string
) {
  toast.add({
    type: "error",
    title,
    description: extractMasterDataError(error, fallback),
  })
}

export function parseActiveFilter(value: string): boolean | undefined {
  if (value === "active") {
    return true
  }
  if (value === "inactive") {
    return false
  }
  return undefined
}

const SEED_LABELS: Array<[keyof SeedMasterDataResultDto, string]> = [
  ["countriesAdded", "countries"],
  ["regionsAdded", "regions"],
  ["languagesAdded", "languages"],
  ["currenciesAdded", "currencies"],
  ["unitsOfMeasureAdded", "UoMs"],
  ["uomConversionsAdded", "conversions"],
  ["taxCodesAdded", "tax codes"],
  ["paymentTermsAdded", "payment terms"],
  ["paymentMethodsAdded", "payment methods"],
  ["numberSequencesAdded", "sequences"],
]

export function formatSeedSummary(result: SeedMasterDataResultDto): string {
  const added = SEED_LABELS.map(
    ([key, label]) => [label, toSafeInt(result[key], 0)] as const
  ).filter(([, count]) => count > 0)

  if (added.length === 0) {
    return "All default master data is already up to date."
  }
  const summary = added.map(([label, count]) => `${count} ${label}`).join(", ")
  return `Added ${summary}.`
}
