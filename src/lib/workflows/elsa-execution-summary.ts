import i18n from "@/lib/i18n"
import type { TFunction } from "i18next"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import type {
  DeserializedWorkflowGraph,
  ElsaCanvasNode,
  InspectExecutionStatus,
  WorkflowExecutionSummary,
  WorkflowJourneyStep,
} from "@/lib/workflows/workflow-types"

function resolveHeadlineForActive(
  faultedNode: ElsaCanvasNode | undefined,
  waitingNode: ElsaCanvasNode | undefined,
  runningNode: ElsaCanvasNode | undefined,
  t: TFunction
): { status: InspectExecutionStatus; headline: string; subtext: string } | null {
  if (faultedNode) {
    return {
      status: "faulted",
      headline: t("workflows.text.failed_at", { name: faultedNode.data.label }),
      subtext: faultedNode.data.inspectMeta?.faultMessage || t("workflows.text.error_halted"),
    }
  }
  if (waitingNode) {
    const actions = (waitingNode.data.inspectMeta?.waitingActions ?? []).map((a) => a.label)
    const subtext =
      actions.length > 0
        ? t("workflows.text.waiting_for", { actions: actions.join(t("workflows.text.or")) })
        : t("workflows.text.waiting_event")
    return {
      status: "waiting",
      headline: t("workflows.text.waiting_at", { name: waitingNode.data.label }),
      subtext,
    }
  }
  if (runningNode) {
    return {
      status: "running",
      headline: t("workflows.text.running_name", { name: runningNode.data.label }),
      subtext: t("workflows.text.actively_executing"),
    }
  }
  return null
}

function resolveHeadlineCopy(
  graph: DeserializedWorkflowGraph,
  lastVisited: ElsaCanvasNode | undefined,
  instance: WorkflowInstanceModel | null,
  t: TFunction
): { status: InspectExecutionStatus; headline: string; subtext: string } {
  const active = resolveHeadlineForActive(
    graph.nodes.find((n) => n.data.inspectMeta?.status === "faulted"),
    graph.nodes.find((n) => n.data.inspectMeta?.status === "waiting"),
    graph.nodes.find((n) => n.data.inspectMeta?.status === "running"),
    t
  )
  if (active) return active

  if (instance?.subStatus === "Cancelled") {
    return {
      status: "unreached",
      headline: t("workflows.text.workflow_cancelled"),
      subtext: lastVisited
        ? t("workflows.text.stopped_after", { name: lastVisited.data.label })
        : t("workflows.text.cancelled_before"),
    }
  }
  return {
    status: "completed",
    headline: lastVisited
      ? t("workflows.text.finished_at", { name: lastVisited.data.label })
      : t("workflows.text.workflow_finished"),
    subtext: t("workflows.text.execution_no_errors"),
  }
}

function toJourneyStep(node: ElsaCanvasNode, idx: number): WorkflowJourneyStep {
  return {
    id: `journey:${node.id}`,
    order: node.data.inspectMeta?.visitOrder ?? idx + 1,
    label: node.data.label,
    status: node.data.inspectMeta?.status ?? "completed",
    nodeId: node.id,
    visitCount: node.data.inspectMeta?.visitCount ?? 1,
  }
}

function findNodeByStatus(
  nodes: ElsaCanvasNode[],
  status: InspectExecutionStatus
): ElsaCanvasNode | undefined {
  return nodes.find((n) => n.data.inspectMeta?.status === status)
}

function getSortedVisitedNodes(nodes: ElsaCanvasNode[]): ElsaCanvasNode[] {
  return nodes
    .filter((n) => n.data.inspectMeta && n.data.inspectMeta.status !== "unreached")
    .toSorted(
      (a, b) => (a.data.inspectMeta?.visitOrder ?? 999) - (b.data.inspectMeta?.visitOrder ?? 999)
    )
}

function resolveCurrentNodeId(
  waitingNode: ElsaCanvasNode | undefined,
  runningNode: ElsaCanvasNode | undefined,
  lastVisited: ElsaCanvasNode | undefined
): string | null {
  return (waitingNode ?? runningNode ?? lastVisited)?.id ?? null
}

export function buildWorkflowExecutionSummary(
  graph: DeserializedWorkflowGraph,
  instance: WorkflowInstanceModel | null,
  t: TFunction = i18n.t.bind(i18n)
): WorkflowExecutionSummary {
  const visitedNodes = getSortedVisitedNodes(graph.nodes)
  const faultedNode = findNodeByStatus(graph.nodes, "faulted")
  const waitingNode = findNodeByStatus(graph.nodes, "waiting")
  const runningNode = findNodeByStatus(graph.nodes, "running")
  const lastVisited = visitedNodes.at(-1)
  const copy = resolveHeadlineCopy(graph, lastVisited, instance, t)

  return {
    ...copy,
    unitLabel: graph.kind === "statemachine" ? "states" : "steps",
    visitedCount: visitedNodes.length,
    totalCount: graph.nodes.length,
    currentNodeId: resolveCurrentNodeId(waitingNode, runningNode, lastVisited),
    faultedNodeId: faultedNode?.id ?? null,
    waitingActions: waitingNode?.data.inspectMeta?.waitingActions ?? [],
    journeySteps: visitedNodes.map((node, index) => toJourneyStep(node, index)),
  }
}
