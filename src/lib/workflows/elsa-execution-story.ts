import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  computeElapsedSince,
  findInitialStateNode,
  getSlotSummaries,
  indexSummariesByActivity,
  isContainerSlot,
  resolveEdgeFriendlyLabel,
} from "@/lib/workflows/elsa-execution-helpers"
import { buildWorkflowExecutionSummary } from "@/lib/workflows/elsa-execution-summary"
import { computeInstanceDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ExecutionStoryMilestone,
  ExecutionStoryRunDetail,
  InspectExecutionStatus,
} from "@/lib/workflows/workflow-types"

export { buildWorkflowExecutionSummary }

interface RawTransitionEvent {
  edge: ElsaCanvasEdge
  label: string
  status: InspectExecutionStatus
  startedAt?: string
  completedAt?: string | null
  durationMs?: number | null
  activityId?: string
  hasSubflow: boolean
}

function isHistoricalEdgeStatus(status?: string): boolean {
  return status === "taken" || status === "faulted" || status === "running"
}

function toSummaryTransitionEvent(
  edge: ElsaCanvasEdge,
  label: string,
  hasSubflow: boolean,
  rec: ActivityExecutionRecordSummary
): RawTransitionEvent {
  return {
    edge, label,
    status: rec.status === "Faulted" ? "faulted" : "completed",
    startedAt: rec.startedAt, completedAt: rec.completedAt,
    durationMs: computeInstanceDurationMs(rec.startedAt, rec.completedAt),
    activityId: rec.activityId, hasSubflow,
  }
}

function collectEventsForSingleEdge(options: {
  edge: ElsaCanvasEdge
  summaryIndex: Map<string, ActivityExecutionRecordSummary[]>
  createdAt?: string
}): RawTransitionEvent[] {
  const { edge, summaryIndex, createdAt } = options
  const tr = edge.data?.transition
  const inspectStatus = edge.data?.inspectMeta?.status
  if (!tr || !isHistoricalEdgeStatus(inspectStatus)) return []
  const label = resolveEdgeFriendlyLabel(edge)
  const hasSubflow = isContainerSlot(tr.action) || isContainerSlot(tr.trigger)
  const anchorSlot = tr.trigger ?? tr.action
  if (!anchorSlot) {
    return [{ edge, label, status: inspectStatus === "faulted" ? "faulted" : "completed", startedAt: createdAt, completedAt: createdAt, durationMs: 0, hasSubflow }]
  }
  return getSlotSummaries(summaryIndex, anchorSlot)
    .filter((r) => r.status === "Completed" || r.status === "Faulted")
    .map((rec) => toSummaryTransitionEvent(edge, label, hasSubflow, rec))
}

function buildGroupedEdgeMilestone(group: RawTransitionEvent[], order: number, startIdx: number): ExecutionStoryMilestone {
  const first = group[0]
  const last = group[group.length - 1]
  const count = group.length
  const runs: ExecutionStoryRunDetail[] = group.map((ev, rIdx) => ({
    id: `${ev.edge.id}:run:${rIdx}`, runNumber: rIdx + 1, status: ev.status,
    startedAt: ev.startedAt, completedAt: ev.completedAt, durationMs: ev.durationMs,
    activityId: ev.activityId, detail: `${ev.edge.source} → ${ev.edge.target}`,
  }))
  return {
    id: `ms:edge:${first.edge.id}:${startIdx}`, order,
    title: count > 1 ? `${first.label} ×${count}` : first.label,
    subtitle: first.edge.source === first.edge.target ? `Repeated in ${first.edge.source}` : `${first.edge.source} → ${first.edge.target}`,
    status: group.some((g) => g.status === "faulted") ? "faulted" : "completed",
    nodeId: first.edge.target, edgeId: first.edge.id,
    fromLabel: first.edge.source, toLabel: first.edge.target, count,
    startedAt: first.startedAt, completedAt: last.completedAt, durationMs: last.durationMs,
    isLoopGroup: count > 1, runs: count > 1 ? runs : undefined, hasSubflow: first.hasSubflow,
  }
}

function buildActiveStateMilestone(
  graph: DeserializedWorkflowGraph,
  order: number
): ExecutionStoryMilestone | null {
  const activeNode = graph.nodes.find(
    (n) => n.data.inspectMeta?.status === "waiting" || n.data.inspectMeta?.status === "running"
  )
  const meta = activeNode?.data.inspectMeta
  if (!activeNode || !meta) return null
  const actionNames = (meta.waitingActions ?? []).map((a) => a.label)
  return {
    id: `ms:active:${activeNode.id}`,
    order,
    title: meta.status === "waiting" ? `Waiting in ${activeNode.data.label}` : `Running ${activeNode.data.label}`,
    subtitle: actionNames.length > 0 ? `Waiting for: ${actionNames.join(" or ")}` : "In progress",
    status: meta.status,
    nodeId: activeNode.id,
    count: 1,
    durationMs: meta.durationMs ?? computeElapsedSince(meta.waitingActions?.[0]?.startedAt),
    waitingActions: meta.waitingActions,
  }
}

function buildInitialMilestone(
  graph: DeserializedWorkflowGraph,
  createdAt?: string
): ExecutionStoryMilestone | null {
  const initial = findInitialStateNode(graph.nodes)
  if (!initial || initial.data.inspectMeta?.status === "unreached") return null
  return {
    id: `ms:start:${initial.id}`,
    order: 1,
    title: `Started in ${initial.data.label}`,
    subtitle: "Workflow entered initial state",
    status: "completed",
    nodeId: initial.id,
    count: 1,
    startedAt: createdAt,
    completedAt: createdAt,
  }
}

function buildStateMachineStory(
  graph: DeserializedWorkflowGraph,
  summaries: ActivityExecutionRecordSummary[],
  instance: WorkflowInstanceModel | null
): ExecutionStoryMilestone[] {
  const milestones: ExecutionStoryMilestone[] = []
  const startMs = buildInitialMilestone(graph, instance?.createdAt)
  if (startMs) milestones.push(startMs)

  const summaryIndex = indexSummariesByActivity(summaries)
  const events = graph.edges
    .flatMap((edge) => collectEventsForSingleEdge({ edge, summaryIndex, createdAt: instance?.createdAt }))
    .toSorted((a, b) => (a.completedAt || a.startedAt || "").localeCompare(b.completedAt || b.startedAt || ""))

  let idx = 0
  while (idx < events.length) {
    let end = idx + 1
    while (end < events.length && events[end].edge.id === events[idx].edge.id) end += 1
    milestones.push(buildGroupedEdgeMilestone(events.slice(idx, end), milestones.length + 1, idx))
    idx = end
  }

  const activeMs = buildActiveStateMilestone(graph, milestones.length + 1)
  if (activeMs) milestones.push(activeMs)
  return milestones
}

function mapSummaryRecordStatus(status: string | undefined, isSuspended: boolean): InspectExecutionStatus {
  if (status === "Faulted") return "faulted"
  if (status === "Running") return isSuspended ? "waiting" : "running"
  return "completed"
}

function toGenericRunDetail(
  rec: ActivityExecutionRecordSummary,
  rIdx: number,
  actId: string,
  isSuspended: boolean
): ExecutionStoryRunDetail {
  return {
    id: `${actId}:run:${rIdx}`,
    runNumber: rIdx + 1,
    status: mapSummaryRecordStatus(rec.status, isSuspended),
    startedAt: rec.startedAt,
    completedAt: rec.completedAt,
    durationMs: computeInstanceDurationMs(rec.startedAt, rec.completedAt),
    activityId: actId,
  }
}

function buildGenericMilestoneGroup(options: {
  group: ActivityExecutionRecordSummary[]
  node: ElsaCanvasNode | undefined
  order: number
  startIdx: number
  isSuspended: boolean
}): ExecutionStoryMilestone {
  const { group, node, order, startIdx, isSuspended } = options
  const first = group[0]
  const last = group[group.length - 1]
  const actId = first.activityId as string
  const inspectMeta = node?.data.inspectMeta
  const status = inspectMeta?.status ?? mapSummaryRecordStatus(last.status, isSuspended)
  const isLoopGroup = group.length > 1
  return {
    id: `ms:node:${actId}:${startIdx}`,
    order,
    title: node?.data.label || first.activityName || actId,
    subtitle: node?.data.categoryVisual.categoryLabel,
    status,
    nodeId: actId,
    count: group.length,
    startedAt: first.startedAt,
    completedAt: last.completedAt,
    durationMs: computeInstanceDurationMs(last.startedAt, last.completedAt),
    isLoopGroup,
    runs: isLoopGroup ? group.map((r, i) => toGenericRunDetail(r, i, actId, isSuspended)) : undefined,
    faultMessage: inspectMeta?.faultMessage,
  }
}

function buildGenericStory(
  graph: DeserializedWorkflowGraph,
  summaries: ActivityExecutionRecordSummary[],
  instance: WorkflowInstanceModel | null
): ExecutionStoryMilestone[] {
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]))
  const relevant = summaries
    .filter((rec) => rec.status !== "Canceled" && Boolean(rec.activityId && nodeById.has(rec.activityId)))
    .toSorted((a, b) => (a.startedAt ?? "").localeCompare(b.startedAt ?? ""))
  const isSuspended = instance?.subStatus === "Suspended"
  const milestones: ExecutionStoryMilestone[] = []
  let idx = 0
  while (idx < relevant.length) {
    let end = idx + 1
    while (end < relevant.length && relevant[end].activityId === relevant[idx].activityId) end += 1
    const actId = relevant[idx].activityId as string
    milestones.push(
      buildGenericMilestoneGroup({
        group: relevant.slice(idx, end), node: nodeById.get(actId),
        order: milestones.length + 1, startIdx: idx, isSuspended,
      })
    )
    idx = end
  }
  return milestones
}

export function buildExecutionStory(options: {
  graph: DeserializedWorkflowGraph
  summaries: ActivityExecutionRecordSummary[]
  instance: WorkflowInstanceModel | null
}): ExecutionStoryMilestone[] {
  const { graph, summaries, instance } = options
  return graph.kind === "statemachine"
    ? buildStateMachineStory(graph, summaries, instance)
    : buildGenericStory(graph, summaries, instance)
}
