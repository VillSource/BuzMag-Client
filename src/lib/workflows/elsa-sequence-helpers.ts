import { MarkerType, Position } from "@xyflow/react"
import i18n from "@/lib/i18n"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { buildCanvasNode, isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export const SYNTHETIC_CONTAINERS: ActivityDescriptor[] = [
  {
    typeName: "Elsa.Sequence",
    name: "Sequence",
    displayName: "Sequence",
    category: "Flow",
    get description() {
      return i18n.t("workflowsUi.studio.containers.sequenceDescription")
    },
    kind: "Task",
    version: 1,
    isBrowsable: true,
    isContainer: true,
    inputs: [],
    outputs: [],
    ports: [{ name: "Done", displayName: "Done", type: "Flow", isBrowsable: true }],
  },
  {
    typeName: "Elsa.Flowchart",
    name: "Flowchart",
    displayName: "Flowchart",
    category: "Flow",
    get description() {
      return i18n.t("workflowsUi.studio.containers.flowchartDescription")
    },
    kind: "Task",
    version: 1,
    isBrowsable: true,
    isContainer: true,
    inputs: [],
    outputs: [],
    ports: [{ name: "Done", displayName: "Done", type: "Flow", isBrowsable: true }],
  },
]

export function mergeSyntheticContainerDescriptors(
  items: ActivityDescriptor[]
): ActivityDescriptor[] {
  const result = items.map((item) => {
    if (item.typeName === "Elsa.Flowchart" || item.typeName === "Elsa.Sequence") {
      return { ...item, isBrowsable: true }
    }
    return item
  })
  const seen = new Set(result.map((item) => item.typeName))
  for (const fallback of SYNTHETIC_CONTAINERS) {
    if (!seen.has(fallback.typeName)) result.push(fallback)
  }
  return result
}

export function layoutSequenceNodes(
  nodes: ElsaCanvasNode[],
  direction: WorkflowLayoutDirection
): ElsaCanvasNode[] {
  const isHorizontal = direction === "LR"
  return nodes.map((node, idx) => {
    const position = isHorizontal ? { x: 64 + idx * 356, y: 160 } : { x: 200, y: 64 + idx * 144 }
    const prevMeta = isPlainObject(node.data.activity.metadata) ? node.data.activity.metadata : {}
    const prevDesigner = isPlainObject(prevMeta.designer) ? prevMeta.designer : {}
    return {
      ...node,
      position,
      targetPosition: isHorizontal ? Position.Left : Position.Top,
      sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
      data: {
        ...node.data,
        activity: {
          ...node.data.activity,
          metadata: { ...prevMeta, designer: { ...prevDesigner, position } },
        },
      },
    }
  })
}

function isSeqExecDone(exec?: ActivityExecutionOverlay): boolean {
  if (!exec) return false
  return (exec.completedCount ?? 0) > 0 || exec.status === "Completed"
}

export function buildSequenceChainEdges(
  nodes: ElsaCanvasNode[],
  executionMap?: Map<string, ActivityExecutionOverlay>
): ElsaCanvasEdge[] {
  const edges: ElsaCanvasEdge[] = []
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const prev = nodes[i]
    const curr = nodes[i + 1]
    const srcDone = isSeqExecDone(executionMap?.get(prev.id))
    const dstExec = executionMap?.get(curr.id)
    const isExecutedPath = srcDone && Boolean(dstExec && dstExec.status !== "Canceled")
    const isActiveRunningPath = srcDone && dstExec?.status === "Running"
    edges.push({
      id: `e:seq:${prev.id}->${curr.id}`,
      source: prev.id,
      target: curr.id,
      sourceHandle: "Done",
      targetHandle: "In",
      type: "elsaEdge",
      animated: isActiveRunningPath,
      markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15 },
      data: {
        portLabel: "Done",
        showPortLabel: false,
        portIndex: 0,
        portCount: 1,
        readOnly: true,
        isSequenceLink: true,
        isExecutedPath,
        isActiveRunningPath,
      },
    })
  }
  return edges
}

export function reorderSequenceNodesByPosition(
  nodes: ElsaCanvasNode[],
  direction: WorkflowLayoutDirection
): { reordered: ElsaCanvasNode[]; changed: boolean } {
  const reordered = nodes.toSorted((a, b) =>
    direction === "LR" ? a.position.x - b.position.x : a.position.y - b.position.y
  )
  const changed = reordered.some((node, idx) => node.id !== nodes[idx]?.id)
  return { reordered, changed }
}

export function deserializeSequenceToFlow(options: {
  rawRoot: Record<string, unknown>
  descriptorMap: Map<string, ActivityDescriptor>
  executionMap?: Map<string, ActivityExecutionOverlay>
  readOnly: boolean
  layoutDirection: WorkflowLayoutDirection
}): DeserializedWorkflowGraph {
  const { rawRoot, descriptorMap, executionMap, readOnly, layoutDirection } = options
  const rawActs = Array.isArray(rawRoot.activities) ? rawRoot.activities : []
  const activities = rawActs.filter(isPlainObject) as ElsaActivityJson[]
  const rawNodes = activities.map((activity, idx) => {
    const node = buildCanvasNode({
      activity,
      descriptorMap,
      executionMap,
      readOnly,
      nodeType: "elsaSequenceStep",
      fallbackPosition:
        layoutDirection === "LR" ? { x: 64 + idx * 356, y: 160 } : { x: 200, y: 64 + idx * 144 },
    })
    node.data.sequenceMeta = { stepIndex: idx, totalSteps: activities.length }
    return node
  })
  const nodes = layoutSequenceNodes(rawNodes, layoutDirection)
  return {
    nodes,
    edges: buildSequenceChainEdges(nodes, executionMap),
    isEditableFlowchart: !readOnly,
    rootType: "Elsa.Sequence",
    kind: "sequence",
    layoutDirection,
    needsAutoLayout: false,
  }
}
