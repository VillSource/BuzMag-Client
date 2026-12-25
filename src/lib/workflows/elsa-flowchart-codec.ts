import { MarkerType, type Viewport } from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  normalizeLayoutDirection,
  orientNodes,
} from "@/lib/workflows/elsa-elk-layout"
import {
  buildCanvasNode,
  collectProjectedTree,
  createBlankWorkflowModel,
  instantiateActivityNode,
  isPlainObject,
  resolveDesignerPosition,
} from "@/lib/workflows/elsa-flowchart-helpers"
import { serializeFlowToDefinition } from "@/lib/workflows/elsa-flowchart-serializer"
import { detectWorkflowKind } from "@/lib/workflows/elsa-multi-kind"
import { deserializeSequenceToFlow } from "@/lib/workflows/elsa-sequence-helpers"
import { deserializeStateMachineToFlow } from "@/lib/workflows/elsa-statemachine-codec"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaConnectionEndpoint,
  ElsaConnectionJson,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export {
  buildCanvasNode,
  createBlankWorkflowModel,
  instantiateActivityNode,
  serializeFlowToDefinition,
}

function readEndpointActivity(
  ep: ElsaConnectionEndpoint | string | undefined
): string {
  return typeof ep === "string" ? ep : (ep?.activity ?? "")
}

function readEndpointPort(
  ep: ElsaConnectionEndpoint | string | undefined,
  legacyPort: string | undefined,
  fallback: string
): string {
  if (typeof ep === "object" && ep?.port) return ep.port
  return legacyPort || fallback
}

function parseConnectionEndpoints(conn: ElsaConnectionJson) {
  const sourceId = readEndpointActivity(conn.source)
  const targetId = readEndpointActivity(conn.target)
  if (!sourceId || !targetId) return null
  return {
    sourceId,
    targetId,
    sourcePort: readEndpointPort(conn.source, conn.sourcePort, "Done"),
    targetPort: readEndpointPort(conn.target, conn.targetPort, "In"),
  }
}

function isExecCompleted(exec?: ActivityExecutionOverlay): boolean {
  if (!exec) return false
  return (exec.completedCount ?? 0) > 0 || exec.status === "Completed"
}

function buildCanvasEdge(options: {
  sourceId: string
  targetId: string
  sourcePort: string
  targetPort: string
  sourcePortIndex: number
  sourcePortCount: number
  readOnly: boolean
  executionMap?: Map<string, ActivityExecutionOverlay>
}): ElsaCanvasEdge {
  const {
    sourceId,
    targetId,
    sourcePort,
    targetPort,
    sourcePortIndex,
    sourcePortCount,
    readOnly,
    executionMap,
  } = options
  const srcCompleted = isExecCompleted(executionMap?.get(sourceId))
  const dstExec = executionMap?.get(targetId)
  const isExecutedPath = srcCompleted && Boolean(dstExec && dstExec.status !== "Canceled")
  const isActiveRunningPath = srcCompleted && dstExec?.status === "Running"

  return {
    id: `e:${sourceId}:${sourcePort}->${targetId}:${targetPort}`,
    source: sourceId,
    target: targetId,
    sourceHandle: sourcePort,
    targetHandle: targetPort,
    type: "elsaEdge",
    animated: isActiveRunningPath,
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    data: {
      portLabel: sourcePort,
      showPortLabel: sourcePortCount > 1 || sourcePort !== "Done",
      portIndex: sourcePortIndex,
      portCount: sourcePortCount,
      readOnly,
      isExecutedPath,
      isActiveRunningPath,
    },
  }
}

function extractRootGraphElements(
  rawRoot: Record<string, unknown>,
  isFlowchart: boolean
) {
  const activities: ElsaActivityJson[] = []
  const connections: ElsaConnectionJson[] = []
  if (!isFlowchart) {
    collectProjectedTree(rawRoot, activities, connections)
    return { activities, connections }
  }
  const rawActs = Array.isArray(rawRoot.activities) ? rawRoot.activities : []
  const rawConns = Array.isArray(rawRoot.connections) ? rawRoot.connections : []
  activities.push(...(rawActs.filter(isPlainObject) as ElsaActivityJson[]))
  connections.push(
    ...(rawConns.filter(isPlainObject) as unknown as ElsaConnectionJson[])
  )
  return { activities, connections }
}

function readRootDesigner(
  rawRoot: Record<string, unknown>
): Record<string, unknown> | null {
  if (
    !isPlainObject(rawRoot.metadata) ||
    !isPlainObject(rawRoot.metadata.designer)
  ) {
    return null
  }
  return rawRoot.metadata.designer
}

function extractRootViewport(
  rawRoot: Record<string, unknown>
): Viewport | undefined {
  const designer = readRootDesigner(rawRoot)
  if (!designer) return undefined
  const pan = isPlainObject(designer.pan) ? designer.pan : undefined
  if (typeof pan?.x !== "number" || typeof pan?.y !== "number") return undefined
  const zoom = typeof designer.zoom === "number" ? designer.zoom : 1
  return { x: pan.x, y: pan.y, zoom }
}

function shouldAutoLayout(
  isFlowchart: boolean,
  activities: ElsaActivityJson[]
): boolean {
  if (!isFlowchart) return true
  return (
    activities.length > 0 &&
    activities.every((act) => resolveDesignerPosition(act) === null)
  )
}

const EDITABLE_ROOT_TYPES = new Set([
  "Elsa.Flowchart",
  "Elsa.Sequence",
  "Elsa.StateMachine",
])

function normalizeSequenceDirection(value: unknown): WorkflowLayoutDirection {
  return value === "LR" ? "LR" : "TB"
}

function tryDeserializeSpecialRoot(options: {
  rawRoot: Record<string, unknown>
  rootType: string
  descriptorMap: Map<string, ActivityDescriptor>
  executionMap?: Map<string, ActivityExecutionOverlay>
  isLocked: boolean
}): DeserializedWorkflowGraph | null {
  const { rawRoot, rootType, descriptorMap, executionMap, isLocked } = options
  if (rootType === "Elsa.StateMachine") {
    return {
      ...deserializeStateMachineToFlow({ rawRoot, descriptorMap, executionMap, readOnly: isLocked }),
      viewport: extractRootViewport(rawRoot),
    }
  }
  if (rootType === "Elsa.Sequence") {
    const layoutDirection = normalizeSequenceDirection(readRootDesigner(rawRoot)?.layoutDirection)
    return {
      ...deserializeSequenceToFlow({ rawRoot, descriptorMap, executionMap, readOnly: isLocked, layoutDirection }),
      viewport: extractRootViewport(rawRoot),
    }
  }
  return null
}

export function deserializeDefinitionToFlow(options: {
  definition: LinkedWorkflowDefinitionModel | null
  descriptorMap: Map<string, ActivityDescriptor>
  executionMap?: Map<string, ActivityExecutionOverlay>
  forceReadOnly?: boolean
}): DeserializedWorkflowGraph {
  const { definition, descriptorMap, executionMap, forceReadOnly } = options
  const isLocked = Boolean(forceReadOnly || definition?.isReadonly)
  const rawRoot = isPlainObject(definition?.root) ? definition.root : null

  if (!rawRoot) {
    return {
      nodes: [],
      edges: [],
      isEditableFlowchart: !isLocked,
      rootType: "Elsa.Flowchart",
      kind: "flowchart",
      layoutDirection: "LR",
    }
  }

  const rootType = String(rawRoot.type ?? "Elsa.Flowchart")
  const special = tryDeserializeSpecialRoot({ rawRoot, rootType, descriptorMap, executionMap, isLocked })
  if (special) return special

  const isFlowchart = rootType === "Elsa.Flowchart"
  const isEditableRoot = EDITABLE_ROOT_TYPES.has(rootType)
  const isEditableFlowchart = isEditableRoot && !isLocked
  const { activities, connections } = extractRootGraphElements(rawRoot, isEditableRoot)

  const rawNodes = activities.map((activity, idx) =>
    buildCanvasNode({
      activity,
      descriptorMap,
      executionMap,
      readOnly: !isEditableFlowchart,
      fallbackPosition: { x: 100 + (idx % 4) * 300, y: 100 + Math.floor(idx / 4) * 160 },
    })
  )

  const portsByNode = new Map(rawNodes.map((n) => [n.id, n.data.outputPorts]))
  const edges = connections.flatMap((conn) => {
    const parsed = parseConnectionEndpoints(conn)
    if (!parsed) return []
    const ports = portsByNode.get(parsed.sourceId) ?? []
    const foundIdx = ports.findIndex((p) => p.name === parsed.sourcePort)
    return [
      buildCanvasEdge({
        ...parsed,
        sourcePortIndex: foundIdx >= 0 ? foundIdx : 0,
        sourcePortCount: ports.length || 1,
        readOnly: !isEditableFlowchart,
        executionMap,
      }),
    ]
  })

  const layoutDirection = normalizeLayoutDirection(readRootDesigner(rawRoot)?.layoutDirection)
  return {
    nodes: orientNodes(rawNodes, layoutDirection),
    edges,
    viewport: extractRootViewport(rawRoot),
    isEditableFlowchart,
    rootType,
    kind: detectWorkflowKind(rootType),
    layoutDirection,
    needsAutoLayout: shouldAutoLayout(isFlowchart, activities),
  }
}
