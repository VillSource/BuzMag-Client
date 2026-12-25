import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  buildFaultMessageMap,
  buildWaitingActionFromEdge,
  computeElapsedSince,
  findInitialStateNode,
  getSlotSummaries,
  indexSummariesByActivity,
  isOverlayWaiting,
  lookupSlotOverlay,
  resolveEdgeFriendlyLabel,
} from "@/lib/workflows/elsa-execution-helpers"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  InspectEdgeStatus,
  InspectExecutionStatus,
  WaitingActionSummary,
} from "@/lib/workflows/workflow-types"

interface EdgeAnalysis {
  edge: ElsaCanvasEdge; status: InspectEdgeStatus; firedCount: number; canceledCount: number
  firstFiredAt?: string; waitingStartedAt?: string; hasSlots: boolean; displayLabel: string
}

interface StateTrackingMaps {
  visited: Set<string>; activeSources: Set<string>
  runningSources: Set<string>; waitingBySource: Map<string, WaitingActionSummary[]>
}

function findEarliestCompletedAt(records: ActivityExecutionRecordSummary[]): string | undefined {
  let earliest: string | undefined
  for (const rec of records) {
    if (rec.status !== "Completed" && rec.status !== "Faulted") continue
    const ts = rec.completedAt || rec.startedAt
    if (ts && (!earliest || ts < earliest)) earliest = ts
  }
  return earliest
}

function maxOverlayField(
  a: ActivityExecutionOverlay | undefined,
  b: ActivityExecutionOverlay | undefined,
  key: "completedCount" | "canceledCount"
): number {
  return Math.max(a?.[key] ?? 0, b?.[key] ?? 0)
}

function anySlotHasStatus(
  slots: Array<ActivityExecutionOverlay | undefined>,
  status: string
): boolean {
  return slots.some((s) => s?.status === status)
}

function resolveSlotEdgeStatus(
  slots: Array<ActivityExecutionOverlay | undefined>,
  hasFaultedSubflow: boolean,
  firedCount: number,
  instance: WorkflowInstanceModel | null
): InspectEdgeStatus {
  if (hasFaultedSubflow || anySlotHasStatus(slots, "Faulted")) return "faulted"
  if (slots.some((s) => isOverlayWaiting(s, instance))) return "waiting"
  if (anySlotHasStatus(slots, "Running")) return "running"
  return firedCount > 0 ? "taken" : "unreached"
}

function resolveWaitingStartedAt(
  status: InspectEdgeStatus,
  trig: ActivityExecutionOverlay | undefined,
  act: ActivityExecutionOverlay | undefined
): string | undefined {
  if (status !== "waiting") return undefined
  return trig?.startedAt ?? act?.startedAt
}

function analyzeStateEdge(options: {
  edge: ElsaCanvasEdge
  executionMap: Map<string, ActivityExecutionOverlay>
  summaryIndex: Map<string, ActivityExecutionRecordSummary[]>
  instance: WorkflowInstanceModel | null
}): EdgeAnalysis {
  const { edge, executionMap, summaryIndex, instance } = options
  const tr = edge.data?.transition
  const trig = lookupSlotOverlay(executionMap, tr?.trigger)
  const act = lookupSlotOverlay(executionMap, tr?.action)
  const firedCount = maxOverlayField(trig, act, "completedCount")
  const hasFaulted = Boolean(edge.data?.hasFaultedSubflow)
  const status = resolveSlotEdgeStatus([trig, act], hasFaulted, firedCount, instance)
  const slotRecs = [...getSlotSummaries(summaryIndex, tr?.trigger), ...getSlotSummaries(summaryIndex, tr?.action)]
  return {
    edge, status, firedCount,
    canceledCount: maxOverlayField(trig, act, "canceledCount"),
    firstFiredAt: findEarliestCompletedAt(slotRecs),
    waitingStartedAt: resolveWaitingStartedAt(status, trig, act),
    hasSlots: Boolean(tr?.trigger || tr?.action),
    displayLabel: resolveEdgeFriendlyLabel(edge),
  }
}

function runSingleBridgePass(
  analyses: EdgeAnalysis[],
  outboundBySource: Map<string, EdgeAnalysis[]>,
  tracking: StateTrackingMaps,
  createdAt?: string
): boolean {
  let changed = false
  for (const item of analyses) {
    if (item.hasSlots || item.status !== "unreached" || !tracking.visited.has(item.edge.source)) continue
    const siblings = outboundBySource.get(item.edge.source) ?? []
    const soleAuto = siblings.length === 1 && !tracking.activeSources.has(item.edge.source)
    if (!tracking.visited.has(item.edge.target) && !soleAuto) continue
    item.status = "taken"
    item.firedCount = 1
    item.firstFiredAt = createdAt
    tracking.visited.add(item.edge.target)
    changed = true
  }
  return changed
}

function inferSlotlessBridges(analyses: EdgeAnalysis[], tracking: StateTrackingMaps, createdAt?: string) {
  const outboundBySource = new Map<string, EdgeAnalysis[]>()
  for (const item of analyses) {
    const list = outboundBySource.get(item.edge.source) ?? []
    list.push(item)
    outboundBySource.set(item.edge.source, list)
  }
  for (let pass = 0; pass < Math.max(2, analyses.length); pass += 1) {
    if (!runSingleBridgePass(analyses, outboundBySource, tracking, createdAt)) break
  }
}

function recordEdgeIntoTracking(item: EdgeAnalysis, tracking: StateTrackingMaps) {
  if (item.status === "waiting") {
    tracking.visited.add(item.edge.source)
    tracking.activeSources.add(item.edge.source)
    const list = tracking.waitingBySource.get(item.edge.source) ?? []
    list.push(buildWaitingActionFromEdge(item.edge, item.waitingStartedAt))
    tracking.waitingBySource.set(item.edge.source, list)
  } else if (item.status === "running") {
    tracking.visited.add(item.edge.source)
    tracking.activeSources.add(item.edge.source)
    tracking.runningSources.add(item.edge.source)
  }
  if (item.firedCount > 0 || item.status === "faulted") {
    tracking.visited.add(item.edge.source)
    tracking.visited.add(item.edge.target)
  }
}

function seedStateTracking(
  graph: DeserializedWorkflowGraph,
  analyses: EdgeAnalysis[],
  instance: WorkflowInstanceModel | null,
  hasSummaries: boolean
): StateTrackingMaps {
  const tracking: StateTrackingMaps = {
    visited: new Set(), activeSources: new Set(), runningSources: new Set(), waitingBySource: new Map(),
  }
  const initialNode = findInitialStateNode(graph.nodes)
  if (initialNode && (hasSummaries || Boolean(instance?.status))) tracking.visited.add(initialNode.id)
  for (const node of graph.nodes) {
    if (node.data.execution && node.data.execution.status !== "Canceled") tracking.visited.add(node.id)
  }
  for (const item of analyses) recordEdgeIntoTracking(item, tracking)
  return tracking
}

function resolveStateStatus(node: ElsaCanvasNode, tracking: StateTrackingMaps): InspectExecutionStatus {
  if (node.data.execution?.status === "Faulted") return "faulted"
  if ((tracking.waitingBySource.get(node.id)?.length ?? 0) > 0) return "waiting"
  if (tracking.runningSources.has(node.id)) return "running"
  return tracking.visited.has(node.id) ? "completed" : "unreached"
}

function buildOrderAndIncomingMaps(
  analyses: EdgeAnalysis[],
  tracking: StateTrackingMaps,
  initialId: string | undefined,
  createdAt?: string
) {
  const takenOrdered = analyses
    .filter((a) => a.status === "taken" || a.status === "faulted")
    .toSorted((a, b) => (a.firstFiredAt ?? "").localeCompare(b.firstFiredAt ?? ""))
  const edgeOrderMap = new Map<string, number>()
  const incomingCount = new Map<string, number>()
  const firstVisitAt = new Map<string, string>()
  if (initialId && tracking.visited.has(initialId)) firstVisitAt.set(initialId, createdAt ?? "")

  takenOrdered.forEach((item, idx) => {
    edgeOrderMap.set(item.edge.id, idx + 1)
    incomingCount.set(item.edge.target, (incomingCount.get(item.edge.target) ?? 0) + Math.max(1, item.firedCount))
    if (!firstVisitAt.has(item.edge.target)) firstVisitAt.set(item.edge.target, item.firstFiredAt ?? "9999")
  })

  const orderedVisited = [...tracking.visited].toSorted((a, b) => {
    if (a === initialId) return -1
    if (b === initialId) return 1
    return (firstVisitAt.get(a) ?? "9999").localeCompare(firstVisitAt.get(b) ?? "9999")
  })
  const nodeOrderMap = new Map<string, number>()
  orderedVisited.forEach((id, idx) => nodeOrderMap.set(id, idx + 1))
  return { edgeOrderMap, incomingCount, nodeOrderMap }
}

function computeVisitCount(
  status: InspectExecutionStatus,
  isInitial: boolean,
  incoming: number
): number {
  if (status === "unreached") return 0
  return isInitial ? 1 + incoming : Math.max(1, incoming)
}

function applyNodeMetaToState(options: {
  node: ElsaCanvasNode; tracking: StateTrackingMaps; initialId?: string
  nodeOrderMap: Map<string, number>; incomingCount: Map<string, number>; faultMap: Map<string, string>
}) {
  const { node, tracking, initialId, nodeOrderMap, incomingCount, faultMap } = options
  const status = resolveStateStatus(node, tracking)
  const waitingActions = tracking.waitingBySource.get(node.id)
  const incoming = incomingCount.get(node.id) ?? 0
  const durationMs = status === "waiting" ? computeElapsedSince(waitingActions?.[0]?.startedAt) : node.data.execution?.durationMs
  node.data.inspectMeta = {
    status, visitOrder: nodeOrderMap.get(node.id),
    visitCount: computeVisitCount(status, node.id === initialId, incoming),
    durationMs, waitingActions, faultMessage: faultMap.get(node.id),
  }
  if (node.data.stateMeta) node.data.stateMeta.isDimmed = status === "unreached"
}

export function buildStateMachineInspectMaps(options: {
  graph: DeserializedWorkflowGraph
  instance: WorkflowInstanceModel | null
  executionMap: Map<string, ActivityExecutionOverlay>
  summaries: ActivityExecutionRecordSummary[]
}) {
  const { graph, instance, executionMap, summaries } = options
  const summaryIndex = indexSummariesByActivity(summaries)
  const faultMap = buildFaultMessageMap(instance?.workflowState?.incidents)
  const analyses = graph.edges.map((edge) => analyzeStateEdge({ edge, executionMap, summaryIndex, instance }))
  const tracking = seedStateTracking(graph, analyses, instance, summaries.length > 0)
  inferSlotlessBridges(analyses, tracking, instance?.createdAt)

  const initialId = findInitialStateNode(graph.nodes)?.id
  const { edgeOrderMap, incomingCount, nodeOrderMap } = buildOrderAndIncomingMaps(
    analyses, tracking, initialId, instance?.createdAt
  )

  for (const node of graph.nodes) {
    applyNodeMetaToState({ node, tracking, initialId, nodeOrderMap, incomingCount, faultMap })
  }
  for (const item of analyses) {
    const inspectMeta = {
      status: item.status, stepOrder: edgeOrderMap.get(item.edge.id),
      firedCount: item.firedCount, canceledCount: item.canceledCount, displayLabel: item.displayLabel,
    }
    item.edge.data = {
      ...item.edge.data, portLabel: item.displayLabel,
      isExecutedPath: item.status === "taken" || item.status === "faulted",
      isActiveRunningPath: item.status === "running", inspectMeta,
    }
    item.edge.animated = item.status === "waiting" || item.status === "running"
  }
}
