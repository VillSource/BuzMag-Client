import type { SeedMasterDataResultDto } from "@/api/generated/types/SeedMasterDataResultDto"
import { toast } from "@/components/ui/toast"
import i18n from "@/lib/i18n"
import { firstFieldValidationMessage } from "@/lib/validation-message"

export interface MasterDataPageMeta {
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

function toSafeInt(value: number | string | undefined, fallback: number, min = 0): number {
  const num = Number(value)
  return Number.isSafeInteger(num) && num >= min ? num : fallback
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
  const firstError = firstFieldValidationMessage(record.errors)
  if (firstError) return firstError
  const candidates = [record.detail, record.title, record.message]
  return candidates.find((c): c is string => typeof c === "string" && c.trim().length > 0) ?? null
}

export function extractMasterDataError(error: unknown, fallback?: string): string {
  const resolvedFallback =
    fallback ??
    i18n.t("adminUi.shared.errors.unexpected", { defaultValue: "An unexpected error occurred." })
  if (typeof error === "string" && error.trim()) {
    return error
  }
  if (!error || typeof error !== "object") {
    return resolvedFallback
  }
  const err = error as Record<string, unknown>
  if (err.data && typeof err.data === "object") {
    const nested = pickNestedError(err.data as Record<string, unknown>)
    if (nested) {
      return nested
    }
  }
  return pickNestedError(err) ?? resolvedFallback
}

export function notifyMasterDataSuccess(title: string, description?: string) {
  toast.add({ type: "success", title, description })
}

export function notifyMasterDataError(title: string, error: unknown, fallback: string) {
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
  ["unitsOfMeasureAdded", "uoms"],
  ["uomConversionsAdded", "conversions"],
  ["taxCodesAdded", "taxCodes"],
  ["paymentTermsAdded", "paymentTerms"],
  ["paymentMethodsAdded", "paymentMethods"],
  ["numberSequencesAdded", "sequences"],
]

export function formatSeedSummary(result: SeedMasterDataResultDto): string {
  const added = SEED_LABELS.map(
    ([key, entity]) =>
      [i18n.t(`adminUi.masterData.seed.entities.${entity}`), toSafeInt(result[key], 0)] as const
  ).filter(([, count]) => count > 0)

  if (added.length === 0) {
    return i18n.t("adminUi.masterData.seed.alreadyUpToDate")
  }
  const summary = added.map(([label, count]) => `${count} ${label}`).join(", ")
  return i18n.t("adminUi.masterData.seed.addedSummary", { summary })
}
