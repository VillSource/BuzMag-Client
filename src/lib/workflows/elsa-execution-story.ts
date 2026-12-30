import i18n from "@/lib/i18n"
import type { TFunction } from "i18next"
import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { buildStateMachineStory } from "@/lib/workflows/elsa-execution-story-statemachine"
import { computeInstanceDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasNode,
  ExecutionStoryMilestone,
  ExecutionStoryRunDetail,
  InspectExecutionStatus,
} from "@/lib/workflows/workflow-types"

export { buildWorkflowExecutionSummary } from "@/lib/workflows/elsa-execution-summary"

function mapSummaryRecordStatus(
  status: string | undefined,
  isSuspended: boolean
): InspectExecutionStatus {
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
  const last = group.at(-1) as ActivityExecutionRecordSummary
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
    runs: isLoopGroup
      ? group.map((r, i) => toGenericRunDetail(r, i, actId, isSuspended))
      : undefined,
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
    .filter(
      (rec) => rec.status !== "Canceled" && Boolean(rec.activityId && nodeById.has(rec.activityId))
    )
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
        group: relevant.slice(idx, end),
        node: nodeById.get(actId),
        order: milestones.length + 1,
        startIdx: idx,
        isSuspended,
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
  t?: TFunction
}): ExecutionStoryMilestone[] {
  const { graph, summaries, instance, t = i18n.t.bind(i18n) } = options
  return graph.kind === "statemachine"
    ? buildStateMachineStory(graph, summaries, instance, t)
    : buildGenericStory(graph, summaries, instance)
}
