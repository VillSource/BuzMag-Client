import type { ActivityExecutionRecordSummary } from "@/api/generated/types/ActivityExecutionRecordSummary"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import {
  buildFaultMessageMap,
  computeElapsedSince,
  resolveEdgeFriendlyLabel,
  resolveOverlayInspectStatus,
} from "@/lib/workflows/elsa-execution-helpers"
import { buildStateMachineInspectMaps } from "@/lib/workflows/elsa-execution-sm-inference"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  ElsaCanvasEdge,
  InspectEdgeStatus,
  InspectExecutionStatus,
  InspectHoverTarget,
  WorkflowInspectViewMode,
} from "@/lib/workflows/workflow-types"

function resolveGenericEdgeStatus(
  edge: ElsaCanvasEdge,
  srcStatus: InspectExecutionStatus,
  dstStatus: InspectExecutionStatus
): InspectEdgeStatus {
  if (edge.data?.hasFaultedSubflow) return "faulted"
  if (srcStatus !== "unreached" && dstStatus === "faulted") return "faulted"
  if (srcStatus !== "completed") return "unreached"
  if (dstStatus === "waiting") return "waiting"
  if (dstStatus === "running") return "running"
  return dstStatus === "completed" ? "taken" : "unreached"
}

function applyGenericNodeMeta(
  graph: DeserializedWorkflowGraph,
  instance: WorkflowInstanceModel | null,
  orderMap: Map<string, number>,
  faultMap: Map<string, string>
): Map<string, InspectExecutionStatus> {
  const nodeStatusMap = new Map<string, InspectExecutionStatus>()
  for (const node of graph.nodes) {
    const exec = node.data.execution
    const status = resolveOverlayInspectStatus(exec, instance)
    nodeStatusMap.set(node.id, status)
    const count = exec?.completedCount ?? exec?.executionCount ?? 1
    const durationMs =
      status === "waiting" ? computeElapsedSince(exec?.startedAt) : exec?.durationMs
    node.data.inspectMeta = {
      status,
      visitOrder: orderMap.get(node.id),
      visitCount: status === "unreached" ? 0 : Math.max(1, count),
      durationMs,
      faultMessage: faultMap.get(node.id),
    }
  }
  return nodeStatusMap
}

function buildGenericInspectMaps(
  graph: DeserializedWorkflowGraph,
  instance: WorkflowInstanceModel | null
) {
  const faultMap = buildFaultMessageMap(instance?.workflowState?.incidents)
  const visitedNodes = graph.nodes
    .filter((n) => resolveOverlayInspectStatus(n.data.execution, instance) !== "unreached")
    .toSorted((a, b) =>
      (a.data.execution?.startedAt ?? "").localeCompare(b.data.execution?.startedAt ?? "")
    )
  const orderMap = new Map<string, number>()
  visitedNodes.forEach((n, idx) => orderMap.set(n.id, idx + 1))

  const nodeStatusMap = applyGenericNodeMeta(graph, instance, orderMap, faultMap)
  for (const edge of graph.edges) {
    const status = resolveGenericEdgeStatus(
      edge,
      nodeStatusMap.get(edge.source) ?? "unreached",
      nodeStatusMap.get(edge.target) ?? "unreached"
    )
    edge.data = {
      ...edge.data,
      isExecutedPath: status === "taken" || status === "faulted",
      isActiveRunningPath: status === "running",
      inspectMeta: { status, displayLabel: resolveEdgeFriendlyLabel(edge) },
    }
    edge.animated = status === "waiting" || status === "running"
  }
}

export function cloneGraphForInspect(graph: DeserializedWorkflowGraph): DeserializedWorkflowGraph {
  const nodes = []
  for (const node of graph.nodes) {
    const stateMeta = node.data.stateMeta ? { ...node.data.stateMeta } : undefined
    nodes.push({ ...node, data: { ...node.data, stateMeta } })
  }
  const edges = []
  for (const edge of graph.edges) {
    edges.push({ ...edge, data: edge.data ? { ...edge.data } : undefined })
  }
  return { ...graph, nodes, edges }
}

export function enrichGraphWithInspectMeta(options: {
  graph: DeserializedWorkflowGraph
  instance: WorkflowInstanceModel | null
  executionMap: Map<string, ActivityExecutionOverlay>
  summaries: ActivityExecutionRecordSummary[]
}): DeserializedWorkflowGraph {
  const cloned = cloneGraphForInspect(options.graph)
  if (cloned.kind === "statemachine") {
    buildStateMachineInspectMaps({ ...options, graph: cloned })
  } else {
    buildGenericInspectMaps(cloned, options.instance)
  }
  return cloned
}

function collectVisiblePathNodeIds(
  graph: DeserializedWorkflowGraph,
  visibleEdges: ElsaCanvasEdge[]
): Set<string> {
  const ids = new Set<string>()
  for (const node of graph.nodes) {
    if (node.data.inspectMeta?.status !== "unreached") ids.add(node.id)
  }
  for (const edge of visibleEdges) {
    ids.add(edge.source)
    ids.add(edge.target)
  }
  return ids
}

function markHoveredNodes(
  baseNodes: DeserializedWorkflowGraph["nodes"],
  hoveredNodeId: string | null | undefined
) {
  if (!hoveredNodeId) return baseNodes
  const nodes = baseNodes.slice()
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i]
    if (node.id === hoveredNodeId && node.data.inspectMeta) {
      const nextMeta = { ...node.data.inspectMeta, isHovered: true }
      nodes[i] = { ...node, data: { ...node.data, inspectMeta: nextMeta } }
    }
  }
  return nodes
}

function markHoveredEdges(
  visibleEdges: DeserializedWorkflowGraph["edges"],
  hoveredEdgeId: string | null | undefined
) {
  if (!hoveredEdgeId) return visibleEdges
  const edges = visibleEdges.slice()
  for (let i = 0; i < edges.length; i += 1) {
    const edge = edges[i]
    if (edge.id === hoveredEdgeId && edge.data?.inspectMeta) {
      const nextMeta = { ...edge.data.inspectMeta, isHovered: true }
      edges[i] = { ...edge, data: { ...edge.data, inspectMeta: nextMeta } }
    }
  }
  return edges
}

export function applyInspectViewAndHover(options: {
  graph: DeserializedWorkflowGraph
  viewMode: WorkflowInspectViewMode
  hoverTarget: InspectHoverTarget | null
}): DeserializedWorkflowGraph {
  const { graph, viewMode, hoverTarget } = options
  const visibleEdges =
    viewMode === "path"
      ? graph.edges.filter((e) => e.data?.inspectMeta?.status !== "unreached")
      : graph.edges
  const visibleIds = viewMode === "path" ? collectVisiblePathNodeIds(graph, visibleEdges) : null
  const baseNodes =
    visibleIds && visibleIds.size > 0
      ? graph.nodes.filter((n) => visibleIds.has(n.id))
      : graph.nodes

  return {
    ...graph,
    nodes: markHoveredNodes(baseNodes, hoverTarget?.nodeId),
    edges: markHoveredEdges(visibleEdges, hoverTarget?.edgeId),
  }
}
