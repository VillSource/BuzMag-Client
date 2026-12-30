import i18n from "@/lib/i18n"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import type { ParsedDocumentSnapshot, ParsedSnapshotField } from "@/lib/approvals/approval-types"
import { isSafeRootRelativeUrl } from "@/lib/safe-url"

const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}$/
const ISO_DATETIME_PREFIX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function humanizeFieldKey(key: string): string {
  return key
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll(/[_-]+/g, " ")
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase())
}

export function formatApprovalTimestamp(isoUtc: string | null | undefined): string {
  if (!isoUtc) {
    return "—"
  }
  const date = new Date(isoUtc)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat(
    i18n.resolvedLanguage === "th" ? "th-TH-u-ca-gregory" : undefined,
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(date)
}

function formatSnapshotString(key: string, label: string, raw: string): ParsedSnapshotField | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }
  if (ISO_DATE_PREFIX.test(trimmed)) {
    return { key, label, value: trimmed, kind: "date" }
  }
  if (ISO_DATETIME_PREFIX.test(trimmed)) {
    return {
      key,
      label,
      value: formatApprovalTimestamp(trimmed),
      kind: "date",
    }
  }
  const kind = key.toLowerCase().includes("status") ? "badge" : "text"
  return { key, label, value: trimmed, kind }
}

function formatSnapshotArray(
  key: string,
  label: string,
  value: readonly unknown[]
): ParsedSnapshotField | null {
  const items = value
    .filter((item): item is string | number => typeof item === "string" || typeof item === "number")
    .map((item) => String(item).trim())
    .filter(Boolean)
  if (items.length === 0) {
    return null
  }
  return { key, label, value: items.join(", "), kind: "text" }
}

function formatSnapshotScalar(key: string, value: unknown): ParsedSnapshotField | null {
  const label = humanizeFieldKey(key)
  if (typeof value === "boolean") {
    return { key, label, value: value ? "Yes" : "No", kind: "boolean" }
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return { key, label, value: value.toLocaleString(), kind: "number" }
  }
  if (typeof value === "string") {
    return formatSnapshotString(key, label, value)
  }
  if (Array.isArray(value)) {
    return formatSnapshotArray(key, label, value)
  }
  return null
}

export function parseDocumentSnapshot(snapshot: string | null | undefined): ParsedDocumentSnapshot {
  if (typeof snapshot !== "string" || snapshot.trim().length === 0) {
    return { fields: [], isMalformed: false, hasData: false }
  }
  try {
    const parsed: unknown = JSON.parse(snapshot)
    if (!isPlainRecord(parsed)) {
      return { fields: [], isMalformed: true, hasData: false }
    }
    const fields: ParsedSnapshotField[] = []
    for (const [key, value] of Object.entries(parsed)) {
      const formatted = formatSnapshotScalar(key, value)
      if (formatted) {
        fields.push(formatted)
      }
    }
    return { fields, isMalformed: false, hasData: fields.length > 0 }
  } catch {
    return { fields: [], isMalformed: true, hasData: false }
  }
}

export function getTaskRowKey(task: WorkflowTaskDto): string {
  return task.assignmentRefId ?? task.taskRefId
}

export function isTaskActionable(task: WorkflowTaskDto): boolean {
  const isExecutionActive =
    task.executionStatus === "Starting" || task.executionStatus === "Running"
  if (!isExecutionActive) {
    return false
  }
  const assignmentStatus = task.assignmentStatus?.trim()
  return !assignmentStatus || assignmentStatus === "Pending"
}

export function parseOpenReviewCount(value: number | string): number {
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0
}

export function getTaskDocumentReference(task: WorkflowTaskDto): string {
  return task.documentNumber?.trim() || task.documentId
}

export function isSafeInternalSourceUrl(url: string | null | undefined): url is string {
  return isSafeRootRelativeUrl(url)
}
