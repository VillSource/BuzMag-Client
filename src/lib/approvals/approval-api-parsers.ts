import type { PendingUserActionDto } from "@/api/generated/types/PendingUserActionDto"
import type {
  ApprovalActionMetadata,
  ApprovalActionVariant,
  ClassifiedApprovalError,
  EligibleApprovalAction,
} from "@/lib/approvals/approval-types"

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function readTrimmedString(
  record: Record<string, unknown>,
  keys: readonly string[]
): string | undefined {
  for (const key of keys) {
    const val = record[key]
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim()
    }
  }
  return undefined
}

function readBooleanFlag(record: Record<string, unknown>, keys: readonly string[]): boolean {
  return keys.some((key) => record[key] === true)
}

function parseVariant(raw: string | undefined): ApprovalActionVariant | undefined {
  const lower = raw?.toLowerCase()
  if (lower === "destructive" || lower === "danger" || lower === "error") {
    return "destructive"
  }
  if (lower === "outline" || lower === "ghost") {
    return "outline"
  }
  if (lower === "secondary") {
    return "secondary"
  }
  if (lower === "default" || lower === "primary") {
    return "default"
  }
  return undefined
}

function parseActionMetadata(raw: unknown): ApprovalActionMetadata {
  if (!isPlainRecord(raw)) {
    return { requireComment: false, allowComment: false }
  }
  const requireComment = readBooleanFlag(raw, [
    "requireComment",
    "requiresComment",
    "commentRequired",
    "requireReason",
    "reasonRequired",
  ])
  const allowComment =
    requireComment ||
    readBooleanFlag(raw, [
      "allowComment",
      "showComment",
      "includeComment",
      "allowReason",
      "showReason",
    ])
  return {
    label: readTrimmedString(raw, ["label", "displayName", "title"]),
    description: readTrimmedString(raw, ["description", "helpText"]),
    confirmTitle: readTrimmedString(raw, ["confirmTitle"]),
    confirmMessage: readTrimmedString(raw, [
      "confirmMessage",
      "confirmationMessage",
      "confirmText",
    ]),
    variant: parseVariant(readTrimmedString(raw, ["variant", "tone", "color"])),
    icon: readTrimmedString(raw, ["icon"]),
    requireComment,
    allowComment,
    commentLabel: readTrimmedString(raw, ["commentLabel", "reasonLabel"]),
    commentPlaceholder: readTrimmedString(raw, ["commentPlaceholder", "reasonPlaceholder"]),
  }
}

function toTrimmedOrNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeSingleAction(entry: PendingUserActionDto): EligibleApprovalAction | null {
  const action = toTrimmedOrNull(entry.action)
  if (!action) {
    return null
  }
  const eventName = toTrimmedOrNull(entry.eventName) ?? action
  const assignmentRefId = toTrimmedOrNull(entry.assignmentRefId)
  return {
    key: `${assignmentRefId ?? "doc"}::${eventName}`,
    eventName,
    action,
    assignmentRefId,
    uiMeta: parseActionMetadata(entry.metadata),
    rawMetadata: isPlainRecord(entry.metadata) ? entry.metadata : null,
  }
}

export function normalizeEligibleActions(
  raw: readonly PendingUserActionDto[] | undefined
): EligibleApprovalAction[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const seen = new Set<string>()
  const result: EligibleApprovalAction[] = []

  for (const entry of raw) {
    const normalized = normalizeSingleAction(entry)
    if (!normalized || seen.has(normalized.key)) {
      continue
    }
    seen.add(normalized.key)
    result.push(normalized)
  }
  return result
}

export function filterActionsForTask(
  actions: readonly EligibleApprovalAction[],
  assignmentRefId: string | null | undefined
): EligibleApprovalAction[] {
  if (!assignmentRefId) {
    return [...actions]
  }
  return actions.filter(
    (item) => item.assignmentRefId === null || item.assignmentRefId === assignmentRefId
  )
}

function separateActionWords(action: string): string {
  return action
    .replaceAll(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll(/[_-]+/g, " ")
}

export function formatActionDisplayLabel(action: EligibleApprovalAction): string {
  if (action.uiMeta.label) {
    return action.uiMeta.label
  }
  return separateActionWords(action.action).replaceAll(/\b\w/g, (char) => char.toUpperCase())
}

const ACTION_VARIANT_RULES: readonly {
  keywords: readonly string[]
  variant: ApprovalActionVariant
}[] = [
  { keywords: ["reject", "deny", "decline"], variant: "destructive" },
  { keywords: ["approve", "accept", "confirm"], variant: "default" },
  { keywords: ["return", "revise", "cancel"], variant: "outline" },
]

export function inferActionButtonVariant(action: EligibleApprovalAction): ApprovalActionVariant {
  if (action.uiMeta.variant) {
    return action.uiMeta.variant
  }
  const words = separateActionWords(action.action).toLowerCase().split(/\W+/)
  const matched = ACTION_VARIANT_RULES.find((rule) =>
    rule.keywords.some((kw) => words.includes(kw))
  )
  return matched?.variant ?? "secondary"
}

function extractErrorStatus(error: unknown): number | undefined {
  if (!isPlainRecord(error)) {
    return undefined
  }
  const direct = error.status ?? error.statusCode
  if (typeof direct === "number") {
    return direct
  }
  if (isPlainRecord(error.response) && typeof error.response.status === "number") {
    return error.response.status
  }
  return undefined
}

function extractProblemMessage(error: unknown): string | undefined {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim()
  }
  if (!isPlainRecord(error)) {
    return undefined
  }
  const direct = readTrimmedString(error, ["detail", "title", "message"])
  if (direct) {
    return direct
  }
  if (isPlainRecord(error.error)) {
    return readTrimmedString(error.error, ["detail", "title", "message"])
  }
  return undefined
}

export function classifyApprovalActionError(
  error: unknown,
  fallback = "Something went wrong while contacting the workflow service."
): ClassifiedApprovalError {
  const status = extractErrorStatus(error)
  const message = extractProblemMessage(error)
  if (status === 400) {
    return {
      kind: "validation",
      status,
      message: message ?? "The request was rejected due to invalid input.",
    }
  }
  if (status === 401) {
    return {
      kind: "unauthorized",
      status,
      message: "Your session has expired. Please sign in again.",
    }
  }
  if (status === 403) {
    return {
      kind: "forbidden",
      status,
      message: "You do not have permission to access or perform this action.",
    }
  }
  if (error instanceof TypeError || message?.toLowerCase().includes("timeout")) {
    return {
      kind: "network",
      status,
      message: "Connection was interrupted or timed out. Refresh the document before retrying.",
    }
  }
  return { kind: "unknown", status, message: message ?? fallback }
}
