import { th } from "date-fns/locale"
import i18n from "@/lib/i18n"
import { formatDistanceToNowStrict } from "date-fns"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { ActivityStatusKey } from "@/api/generated/types/ActivityStatus"
import type { Bookmark } from "@/api/generated/types/Bookmark"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowExecutionLogRecord } from "@/api/generated/types/WorkflowExecutionLogRecord"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { extractItemsArray, toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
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

export function parseWorkflowInstanceModel(raw: unknown): WorkflowInstanceModel | null {
  if (!isRecord(raw)) {
    return null
  }
  if ("id" in raw || "workflowState" in raw || "status" in raw) {
    return raw as WorkflowInstanceModel
  }
  return null
}

export function parseExecutionSummaries(raw: unknown): ActivityExecutionRecordSummary[] {
  return extractItemsArray<ActivityExecutionRecordSummary>(raw)
}

export function parseActivityExecutions(raw: unknown): ActivityExecutionRecord[] {
  return extractItemsArray<ActivityExecutionRecord>(raw)
}

export function filterActivityExecutionsForTarget(
  records: ActivityExecutionRecord[],
  selectedNodeId: string | null,
  selectedActivityNodeId: string | null
): ActivityExecutionRecord[] {
  return records.filter((rec) => {
    if (selectedActivityNodeId && rec.activityNodeId === selectedActivityNodeId) {
      return true
    }
    return Boolean(selectedNodeId && rec.activityId === selectedNodeId)
  })
}

export function parseJournalRecords(raw: unknown): WorkflowExecutionLogRecord[] {
  const items = extractItemsArray<WorkflowExecutionLogRecord>(raw)
  return items.toSorted((a, b) => toSafeNumber(a.sequence, 0) - toSafeNumber(b.sequence, 0))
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
  Completed: 2,
  Canceled: 1,
}

function computeDuration(startedAt?: string, completedAt?: string | null): number | null {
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
  return (STATUS_PRIORITY[incoming] ?? 0) >= (STATUS_PRIORITY[current] ?? 0) ? incoming : current
}

function collectActiveBookmarkKeys(bookmarks?: Bookmark[] | null): Set<string> {
  const keys = new Set<string>()
  for (const bm of bookmarks ?? []) {
    if (bm.activityId) keys.add(bm.activityId)
    if (bm.activityNodeId) keys.add(bm.activityNodeId)
  }
  return keys
}

function isRecordBookmarked(
  record: ActivityExecutionRecordSummary,
  activeBookmarks: Set<string>
): boolean {
  const idMatch = Boolean(record.activityId && activeBookmarks.has(record.activityId))
  const nodeMatch = Boolean(record.activityNodeId && activeBookmarks.has(record.activityNodeId))
  if (activeBookmarks.size > 0) return idMatch || nodeMatch
  return record.status === "Running" && Boolean(record.hasBookmarks)
}

function createInitialOverlay(
  record: ActivityExecutionRecordSummary,
  activityId: string,
  activeBookmarks: Set<string>
): ActivityExecutionOverlay {
  const status = record.status ?? "Completed"
  const isActivelyBookmarked = isRecordBookmarked(record, activeBookmarks)
  return {
    activityId,
    activityNodeId: record.activityNodeId,
    status,
    executionCount: 1,
    completedCount: status === "Completed" ? 1 : 0,
    canceledCount: status === "Canceled" ? 1 : 0,
    runningCount: status === "Running" ? 1 : 0,
    hasBookmarks: isActivelyBookmarked,
    isActivelyBookmarked,
    faultCount: toSafeNumber(record.aggregateFaultCount, 0),
    startedAt: record.startedAt,
    completedAt: record.completedAt,
    durationMs: computeDuration(record.startedAt, record.completedAt),
  }
}

function incrementStatusCounters(existing: ActivityExecutionOverlay, status: ActivityStatusKey) {
  if (status === "Completed") existing.completedCount = (existing.completedCount ?? 0) + 1
  if (status === "Canceled") existing.canceledCount = (existing.canceledCount ?? 0) + 1
  if (status === "Running") existing.runningCount = (existing.runningCount ?? 0) + 1
}

function mergeOverlayRecord(
  existing: ActivityExecutionOverlay,
  record: ActivityExecutionRecordSummary,
  activeBookmarks: Set<string>
) {
  const status = record.status ?? "Completed"
  const durationMs = computeDuration(record.startedAt, record.completedAt)
  const bookmarked = isRecordBookmarked(record, activeBookmarks)
  existing.executionCount += 1
  incrementStatusCounters(existing, status)
  existing.status = pickHigherPriorityStatus(existing.status, status)
  existing.isActivelyBookmarked = Boolean(existing.isActivelyBookmarked || bookmarked)
  existing.hasBookmarks = Boolean(existing.isActivelyBookmarked)
  existing.faultCount += toSafeNumber(record.aggregateFaultCount, 0)
  if (record.startedAt && (!existing.startedAt || record.startedAt < existing.startedAt)) {
    existing.startedAt = record.startedAt
  }
  if (status !== "Canceled" && durationMs !== null) existing.durationMs = durationMs
  existing.completedAt = record.completedAt ?? existing.completedAt
}

export function buildExecutionOverlayMap(
  summaries: ActivityExecutionRecordSummary[],
  bookmarks?: Bookmark[] | null
): Map<string, ActivityExecutionOverlay> {
  const byActivityId = new Map<string, ActivityExecutionOverlay>()
  const activeBookmarks = collectActiveBookmarkKeys(bookmarks)

  for (const record of summaries) {
    const activityId = record.activityId || record.activityNodeId
    if (!activityId) continue
    const existing = byActivityId.get(activityId)
    if (!existing) {
      const overlay = createInitialOverlay(record, activityId, activeBookmarks)
      byActivityId.set(activityId, overlay)
      if (record.activityNodeId) byActivityId.set(record.activityNodeId, overlay)
      continue
    }
    mergeOverlayRecord(existing, record, activeBookmarks)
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
  return formatDistanceToNowStrict(parsed, {
    addSuffix: true,
    locale: i18n.resolvedLanguage === "th" ? th : undefined,
  })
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
