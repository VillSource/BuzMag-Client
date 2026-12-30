import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import i18n from "@/lib/i18n"
import { formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"

export type PropertyChangeKind = "new" | "updated"

export interface InstanceMetadataRow {
  label: string
  value: string
  mono?: boolean
}

export function isEmptyRecord(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return true
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === "object") return Object.keys(value as object).length === 0
  return false
}

export function countPayloadEntries(payload: unknown): number {
  if (!payload || typeof payload !== "object") return 0
  return Array.isArray(payload) ? payload.length : Object.keys(payload).length
}

export function extractPropertyEntries(properties: unknown): Array<[string, unknown]> {
  if (!properties || typeof properties !== "object" || Array.isArray(properties)) {
    return []
  }
  return Object.entries(properties as Record<string, unknown>)
}

export function formatCopyText(value: unknown): string {
  if (typeof value === "string") return value
  return JSON.stringify(value ?? null, null, 2)
}

export function buildPropertySnapshot(entries: Array<[string, unknown]>): Map<string, string> {
  const snapshot = new Map<string, string>()
  for (const [key, val] of entries) {
    snapshot.set(key, formatCopyText(val))
  }
  return snapshot
}

export function computePropertySnapshotDiff(
  prev: Map<string, string>,
  next: Map<string, string>
): Map<string, PropertyChangeKind> {
  const diff = new Map<string, PropertyChangeKind>()
  for (const [key, serialized] of next) {
    if (!prev.has(key)) {
      diff.set(key, "new")
    } else if (prev.get(key) !== serialized) {
      diff.set(key, "updated")
    }
  }
  return diff
}

function formatInstanceStatus(instance: WorkflowInstanceModel): string {
  const base = instance.status ?? "Unknown"
  return instance.subStatus ? `${base} (${instance.subStatus})` : base
}

export function buildInstanceMetadataRows(instance: WorkflowInstanceModel): InstanceMetadataRow[] {
  const state = instance.workflowState
  const rows: InstanceMetadataRow[] = [
    { label: i18n.t("workflows.text.status"), value: formatInstanceStatus(instance) },
    { label: i18n.t("workflows.text.version"), value: `v${instance.version ?? 1}`, mono: true },
    {
      label: i18n.t("workflows.text.correlation_id"),
      value: instance.correlationId || "—",
      mono: true,
    },
    {
      label: i18n.t("workflowsUi.running.metadata.activeBookmarks"),
      value: String(state?.bookmarks?.length ?? 0),
      mono: true,
    },
    { label: i18n.t("workflows.text.updated"), value: formatRelativeTimestamp(instance.updatedAt) },
  ]
  if (state?.executionLogSequence !== undefined) {
    rows.push({
      label: i18n.t("workflowsUi.running.metadata.logSequence"),
      value: String(state.executionLogSequence),
      mono: true,
    })
  }
  if (instance.parentWorkflowInstanceId) {
    rows.push({
      label: i18n.t("workflowsUi.running.metadata.parentInstance"),
      value: instance.parentWorkflowInstanceId,
      mono: true,
    })
  }
  return rows
}
