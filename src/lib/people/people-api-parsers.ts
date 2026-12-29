import i18n from "@/lib/i18n"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"

export {
  buildOptionItemsMap,
  formatAddressSummary,
  formatOrgDate as formatPeopleDate,
  formatOrgError as formatPeopleError,
  fromDateInputValue,
  normalizeNullableText,
  parseOrgPaged as parsePeoplePaged,
  safeStr,
  toDateInputValue,
  toSafeNumber,
  type OrgPagedResult as PeoplePagedResult,
} from "@/lib/organization/org-api-parsers"

export type WorkerLifecycleKind =
  | "confirm-probation"
  | "extend-probation"
  | "leave"
  | "return-leave"
  | "suspend"
  | "reinstate"
  | "terminate"
  | "rehire"
  | "cancel-pre-hire"

export interface WorkerLifecycleOption {
  kind: WorkerLifecycleKind
  label: string
  destructive?: boolean
}

export function optionalFilterParam(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed || trimmed === "all") {
    return undefined
  }
  return trimmed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function pickFirstString(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const val = record[key]
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim()
    }
  }
  return null
}

function coerceOptionItem(raw: unknown): UnifiedOptionItemDto | null {
  if (!isRecord(raw)) {
    return null
  }
  const value = pickFirstString(raw, ["value", "code", "refId", "referenceId"])
  if (!value) {
    return null
  }
  const label = pickFirstString(raw, ["label", "name", "title"]) ?? value
  return {
    value,
    label,
    description: typeof raw.description === "string" ? raw.description : null,
    disable: Boolean(raw.disable),
    metadata: isRecord(raw.metadata) ? raw.metadata : {},
  }
}

function extractRawOptionList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw
  }
  if (isRecord(raw) && Array.isArray(raw.items)) {
    return raw.items
  }
  if (isRecord(raw) && Array.isArray(raw.data)) {
    return raw.data
  }
  return []
}

export function parseUnifiedOptions(
  raw: unknown,
  fallback: UnifiedOptionItemDto[] = []
): UnifiedOptionItemDto[] {
  const parsed = extractRawOptionList(raw)
    .map(coerceOptionItem)
    .filter((item): item is UnifiedOptionItemDto => item !== null)
  return parsed.length > 0 ? parsed : fallback
}

export function formatPeopleDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—"
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat(
    i18n.resolvedLanguage === "th" ? "th-TH-u-ca-gregory" : undefined,
    {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(parsed)
}

export function todayDateInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}

export function getInitials(fullName: string | null | undefined): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "P"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts.at(-1)?.[0] ?? ""}`.toUpperCase()
}

export function formatSnapshotJson(raw: string | null | undefined): string {
  if (!raw || raw.trim().length === 0) {
    return "—"
  }
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}

export function isScheduledTransactionState(state: string | null | undefined): boolean {
  const norm = (state ?? "").toLowerCase()
  return norm.includes("schedul") || norm.includes("pending") || norm.includes("future")
}

const SPECIAL_STATUS_ACTIONS: Array<{
  pattern: RegExp
  actions: WorkerLifecycleOption[]
}> = [
  {
    pattern: /^(?:terminat|cancel)/,
    actions: [{ kind: "rehire", label: "Rehire worker" }],
  },
  {
    pattern: /prehire|pre-hire|pending/,
    actions: [
      { kind: "cancel-pre-hire", label: "Cancel pre-hire", destructive: true },
      { kind: "terminate", label: "Terminate", destructive: true },
    ],
  },
  {
    pattern: /leave/,
    actions: [
      { kind: "return-leave", label: "Return from leave" },
      { kind: "terminate", label: "Terminate", destructive: true },
    ],
  },
  {
    pattern: /suspend/,
    actions: [
      { kind: "reinstate", label: "Reinstate worker" },
      { kind: "terminate", label: "Terminate", destructive: true },
    ],
  },
]

export function getWorkerLifecycleActions(
  currentStatus: string | null | undefined,
  hasProbationEnd: boolean
): WorkerLifecycleOption[] {
  const norm = (currentStatus ?? "").trim().toLowerCase()
  const matched = SPECIAL_STATUS_ACTIONS.find((entry) => entry.pattern.test(norm))
  if (matched) {
    return matched.actions
  }
  const probation: WorkerLifecycleOption[] =
    norm.includes("probat") || hasProbationEnd
      ? [
          { kind: "confirm-probation", label: "Confirm probation" },
          { kind: "extend-probation", label: "Extend probation" },
        ]
      : []
  return [
    ...probation,
    { kind: "leave", label: "Start leave of absence" },
    { kind: "suspend", label: "Suspend worker" },
    { kind: "terminate", label: "Terminate", destructive: true },
  ]
}
