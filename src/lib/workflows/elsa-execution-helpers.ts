import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { ActivityIncident } from "@/api/generated/types/ActivityIncident"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { formatTransitionLabel } from "@/lib/workflows/elsa-multi-kind"
import type {
  ActivityExecutionOverlay,
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  InspectExecutionStatus,
  WaitingActionSummary,
} from "@/lib/workflows/workflow-types"

const CONTAINER_ACTIVITY_TYPES = new Set([
  "Elsa.Flowchart",
  "Elsa.Sequence",
  "Elsa.StateMachine",
])

export function isContainerSlot(activity?: ElsaActivityJson | null): boolean {
  return Boolean(activity && CONTAINER_ACTIVITY_TYPES.has(activity.type))
}

export function detectWaitingActionKind(
  activity?: ElsaActivityJson | null
): "user" | "timer" | "event" {
  const type = (activity?.type ?? "").toLowerCase()
  if (type.includes("timer") || type.includes("delay") || type.includes("cron")) {
    return "timer"
  }
  if (type.includes("useraction") || type.includes("usertask")) {
    return "user"
  }
  return "event"
}

export function lookupSlotOverlay(
  executionMap: Map<string, ActivityExecutionOverlay>,
  slot?: ElsaActivityJson | null
): ActivityExecutionOverlay | undefined {
  if (!slot) return undefined
  return (
    executionMap.get(slot.id) ??
    (slot.nodeId ? executionMap.get(slot.nodeId) : undefined)
  )
}

export function resolveEdgeFriendlyLabel(edge: ElsaCanvasEdge): string {
  const tr = edge.data?.transition
  if (tr) return formatTransitionLabel(tr)
  return edge.data?.portLabel || "Next"
}

export function isOverlayWaiting(
  overlay: ActivityExecutionOverlay | undefined,
  instance?: WorkflowInstanceModel | null
): boolean {
  if (!overlay || overlay.status !== "Running") return false
  return Boolean(
    overlay.isActivelyBookmarked ||
      overlay.hasBookmarks ||
      instance?.subStatus === "Suspended"
  )
}

export function resolveOverlayInspectStatus(
  overlay: ActivityExecutionOverlay | undefined,
  instance?: WorkflowInstanceModel | null
): InspectExecutionStatus {
  if (!overlay) return "unreached"
  if (overlay.status === "Faulted") return "faulted"
  if (isOverlayWaiting(overlay, instance)) return "waiting"
  if (overlay.status === "Running") return "running"
  if ((overlay.completedCount ?? 0) > 0 || overlay.status === "Completed") {
    return "completed"
  }
  return "unreached"
}

export function buildFaultMessageMap(
  incidents?: ActivityIncident[] | null
): Map<string, string> {
  const map = new Map<string, string>()
  for (const inc of incidents ?? []) {
    if (inc.activityId && inc.message && !map.has(inc.activityId)) {
      map.set(inc.activityId, inc.message)
    }
  }
  return map
}

export function indexSummariesByActivity(
  summaries: ActivityExecutionRecordSummary[]
): Map<string, ActivityExecutionRecordSummary[]> {
  const map = new Map<string, ActivityExecutionRecordSummary[]>()
  for (const rec of summaries) {
    const keys = [rec.activityId, rec.activityNodeId].filter(
      (k): k is string => Boolean(k)
    )
    for (const key of new Set(keys)) {
      const list = map.get(key)
      if (list) list.push(rec)
      else map.set(key, [rec])
    }
  }
  return map
}

export function getSlotSummaries(
  summaryIndex: Map<string, ActivityExecutionRecordSummary[]>,
  slot?: ElsaActivityJson | null
): ActivityExecutionRecordSummary[] {
  if (!slot) return []
  return summaryIndex.get(slot.id) ?? (slot.nodeId ? summaryIndex.get(slot.nodeId) : undefined) ?? []
}

export function computeElapsedSince(iso?: string | null): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : Math.max(0, Date.now() - ms)
}

export function buildWaitingActionFromEdge(
  edge: ElsaCanvasEdge,
  startedAt?: string
): WaitingActionSummary {
  const tr = edge.data?.transition
  const label = resolveEdgeFriendlyLabel(edge)
  return {
    id: edge.id,
    label,
    kind: detectWaitingActionKind(tr?.trigger ?? tr?.action),
    edgeId: edge.id,
    targetState: tr?.to || edge.target,
    startedAt,
  }
}

export function findInitialStateNode(nodes: ElsaCanvasNode[]): ElsaCanvasNode | null {
  return nodes.find((n) => n.data.stateMeta?.isInitial) ?? nodes[0] ?? null
}
