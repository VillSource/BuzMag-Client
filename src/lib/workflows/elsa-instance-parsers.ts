import { formatDistanceToNowStrict } from "date-fns"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { ActivityStatusKey } from "@/api/generated/types/ActivityStatus"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowExecutionLogRecord } from "@/api/generated/types/WorkflowExecutionLogRecord"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import {
  extractItemsArray,
  toSafeNumber,
} from "@/lib/workflows/elsa-api-parsers"
import type {
  ActivityExecutionOverlay,
  PagedWorkflowInstances,
} from "@/lib/workflows/workflow-types"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function parsePagedInstances(raw: unknown): PagedWorkflowInstances {
  const items = extractItemsArray<WorkflowInstanceSummary>(raw)
  const totalCount = isRecord(raw)
    ? toSafeNumber(raw.totalCount ?? raw.count, items.length)
    : items.length
  return { items, totalCount }
}

export function parseWorkflowInstanceModel(
  raw: unknown
): WorkflowInstanceModel | null {
  if (!isRecord(raw)) {
    return null
  }
  if ("id" in raw || "workflowState" in raw || "status" in raw) {
    return raw as WorkflowInstanceModel
  }
  return null
}

export function parseExecutionSummaries(
  raw: unknown
): ActivityExecutionRecordSummary[] {
  return extractItemsArray<ActivityExecutionRecordSummary>(raw)
}

export function parseActivityExecutions(
  raw: unknown
): ActivityExecutionRecord[] {
  return extractItemsArray<ActivityExecutionRecord>(raw)
}

export function parseJournalRecords(
  raw: unknown
): WorkflowExecutionLogRecord[] {
  const items = extractItemsArray<WorkflowExecutionLogRecord>(raw)
  return items.toSorted(
    (a, b) => toSafeNumber(a.sequence, 0) - toSafeNumber(b.sequence, 0)
  )
}

export function parseInstanceVariables(raw: unknown): ResolvedVariableModel[] {
  if (isRecord(raw) && Array.isArray(raw.variables)) {
    return raw.variables as ResolvedVariableModel[]
  }
  return extractItemsArray<ResolvedVariableModel>(raw)
}

const STATUS_PRIORITY: Record<ActivityStatusKey, number> = {
  Faulted: 5,
  Running: 4,
  Pending: 3,
  Canceled: 2,
  Completed: 1,
}

function computeDuration(
  startedAt?: string,
  completedAt?: string | null
): number | null {
  if (!startedAt) {
    return null
  }
  const startMs = Date.parse(startedAt)
  const endMs = completedAt ? Date.parse(completedAt) : Date.now()
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return null
  }
  return Math.max(0, endMs - startMs)
}

function pickHigherPriorityStatus(
  current: ActivityStatusKey,
  incoming: ActivityStatusKey | undefined
): ActivityStatusKey {
  if (!incoming) {
    return current
  }
  return (STATUS_PRIORITY[incoming] ?? 0) >= (STATUS_PRIORITY[current] ?? 0)
    ? incoming
    : current
}

export function buildExecutionOverlayMap(
  summaries: ActivityExecutionRecordSummary[]
): Map<string, ActivityExecutionOverlay> {
  const byActivityId = new Map<string, ActivityExecutionOverlay>()

  for (const record of summaries) {
    const activityId = record.activityId || record.activityNodeId
    if (!activityId) {
      continue
    }
    const existing = byActivityId.get(activityId)
    const faultCount = toSafeNumber(record.aggregateFaultCount, 0)
    const durationMs = computeDuration(record.startedAt, record.completedAt)

    if (!existing) {
      const overlay: ActivityExecutionOverlay = {
        activityId,
        activityNodeId: record.activityNodeId,
        status: record.status ?? "Completed",
        executionCount: 1,
        hasBookmarks: Boolean(record.hasBookmarks),
        faultCount,
        startedAt: record.startedAt,
        completedAt: record.completedAt,
        durationMs,
      }
      byActivityId.set(activityId, overlay)
      if (record.activityNodeId) {
        byActivityId.set(record.activityNodeId, overlay)
      }
      continue
    }

    existing.executionCount += 1
    existing.status = pickHigherPriorityStatus(existing.status, record.status)
    existing.hasBookmarks = existing.hasBookmarks || Boolean(record.hasBookmarks)
    existing.faultCount += faultCount
    existing.completedAt = record.completedAt ?? existing.completedAt
    existing.durationMs = durationMs ?? existing.durationMs
  }

  return byActivityId
}

export function formatDurationMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) {
    return "—"
  }
  if (ms < 1000) {
    return `${Math.round(ms)}ms`
  }
  if (ms < 60_000) {
    return `${(ms / 1000).toFixed(1)}s`
  }
  const mins = Math.floor(ms / 60_000)
  const secs = Math.round((ms % 60_000) / 1000)
  return `${mins}m ${secs}s`
}

export function formatRelativeTimestamp(iso?: string | null): string {
  if (!iso) {
    return "—"
  }
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) {
    return "—"
  }
  return formatDistanceToNowStrict(parsed, { addSuffix: true })
}

export function computeInstanceDurationMs(
  createdAt?: string,
  finishedAt?: string | null
): number | null {
  return computeDuration(createdAt, finishedAt)
}

export function extractNewInstanceId(response: unknown): string | null {
  if (!isRecord(response)) {
    return null
  }
  const direct =
    response.workflowInstanceId ??
    response.instanceId ??
    (isRecord(response.workflowState) ? response.workflowState.id : undefined) ??
    response.id
  return typeof direct === "string" && direct.trim() ? direct : null
}
