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
  runningNode: ElsaCanvasNode | undefined
): { status: InspectExecutionStatus; headline: string; subtext: string } | null {
  if (faultedNode) {
    return {
      status: "faulted",
      headline: `Failed at ${faultedNode.data.label}`,
      subtext:
        faultedNode.data.inspectMeta?.faultMessage ||
        "An error halted this workflow run.",
    }
  }
  if (waitingNode) {
    const actions = (waitingNode.data.inspectMeta?.waitingActions ?? []).map(
      (a) => a.label
    )
    const subtext =
      actions.length > 0
        ? `Waiting for: ${actions.join(" or ")}`
        : "Paused waiting for an external event."
    return {
      status: "waiting",
      headline: `Waiting at ${waitingNode.data.label}`,
      subtext,
    }
  }
  if (runningNode) {
    return {
      status: "running",
      headline: `Running ${runningNode.data.label}`,
      subtext: "Workflow is actively executing.",
    }
  }
  return null
}

function resolveHeadlineCopy(
  graph: DeserializedWorkflowGraph,
  lastVisited: ElsaCanvasNode | undefined,
  instance: WorkflowInstanceModel | null
): { status: InspectExecutionStatus; headline: string; subtext: string } {
  const active = resolveHeadlineForActive(
    graph.nodes.find((n) => n.data.inspectMeta?.status === "faulted"),
    graph.nodes.find((n) => n.data.inspectMeta?.status === "waiting"),
    graph.nodes.find((n) => n.data.inspectMeta?.status === "running")
  )
  if (active) return active

  if (instance?.subStatus === "Cancelled") {
    return {
      status: "unreached",
      headline: "Workflow cancelled",
      subtext: lastVisited
        ? `Stopped after ${lastVisited.data.label}`
        : "Run was cancelled before completing.",
    }
  }
  return {
    status: "completed",
    headline: lastVisited ? `Finished at ${lastVisited.data.label}` : "Workflow finished",
    subtext: "Execution completed without errors.",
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
    .toSorted((a, b) => (a.data.inspectMeta?.visitOrder ?? 999) - (b.data.inspectMeta?.visitOrder ?? 999))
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
  instance: WorkflowInstanceModel | null
): WorkflowExecutionSummary {
  const visitedNodes = getSortedVisitedNodes(graph.nodes)
  const faultedNode = findNodeByStatus(graph.nodes, "faulted")
  const waitingNode = findNodeByStatus(graph.nodes, "waiting")
  const runningNode = findNodeByStatus(graph.nodes, "running")
  const lastVisited = visitedNodes[visitedNodes.length - 1]
  const copy = resolveHeadlineCopy(graph, lastVisited, instance)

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
