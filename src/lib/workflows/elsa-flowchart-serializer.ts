import type { Viewport } from "@xyflow/react"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import { serializeFlowToStateMachineRoot } from "@/lib/workflows/elsa-statemachine-codec"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaConnectionJson,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

function serializeNodeToActivity(
  node: ElsaCanvasNode,
  defKey: string,
  rootId: string
): ElsaActivityJson {
  const clone = structuredClone(node.data.activity)
  clone.id = node.id
  clone.nodeId = clone.nodeId || `${defKey}:${rootId}:${node.id}`
  const prevMeta = isPlainObject(clone.metadata) ? clone.metadata : {}
  const prevDesigner = isPlainObject(prevMeta.designer) ? prevMeta.designer : {}
  clone.metadata = {
    ...prevMeta,
    designer: {
      ...prevDesigner,
      position: {
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
      },
    },
  }
  return clone
}

function resolveRootDesigner(
  viewport: Viewport | undefined,
  existingMeta: Record<string, unknown>,
  layoutDirection?: WorkflowLayoutDirection
): Record<string, unknown> {
  const prev = isPlainObject(existingMeta.designer) ? existingMeta.designer : {}
  const next: Record<string, unknown> = { ...prev }
  if (viewport) {
    next.pan = { x: Math.round(viewport.x), y: Math.round(viewport.y) }
    next.zoom = Number(viewport.zoom.toFixed(2))
  }
  if (layoutDirection) next.layoutDirection = layoutDirection
  return next
}

function buildSerializedRoot(params: {
  existingRoot: Record<string, unknown>
  defKey: string
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  activities: ElsaActivityJson[]
  connections: ElsaConnectionJson[]
  viewport?: Viewport
  layoutDirection?: WorkflowLayoutDirection
}) {
  const { existingRoot, defKey, nodes, edges, activities, connections, viewport } =
    params
  const rootId =
    typeof existingRoot.id === "string" && existingRoot.id
      ? existingRoot.id
      : "Flowchart1"
  const rootType =
    typeof existingRoot.type === "string" && existingRoot.type
      ? existingRoot.type
      : "Elsa.Flowchart"
  const existingMeta = isPlainObject(existingRoot.metadata)
    ? existingRoot.metadata
    : {}
  const baseRoot = {
    ...existingRoot,
    id: rootId,
    nodeId:
      typeof existingRoot.nodeId === "string"
        ? existingRoot.nodeId
        : `${defKey}:${rootId}`,
    type: rootType,
    version: typeof existingRoot.version === "number" ? existingRoot.version : 1,
    metadata: {
      ...existingMeta,
      designer: resolveRootDesigner(
        viewport,
        existingMeta,
        params.layoutDirection
      ),
    },
  }

  if (rootType === "Elsa.StateMachine") {
    return serializeFlowToStateMachineRoot({ baseRoot, nodes, edges })
  }
  if (rootType === "Elsa.Sequence") {
    const { connections: _c, ...seqBase } = baseRoot as Record<string, unknown>
    return { ...seqBase, activities }
  }
  return { ...baseRoot, activities, connections }
}

export function serializeFlowToDefinition(options: {
  definition: LinkedWorkflowDefinitionModel
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  viewport?: Viewport
  layoutDirection?: WorkflowLayoutDirection
}): WorkflowDefinitionModel {
  const { definition, nodes, edges, viewport } = options
  const existingRoot = isPlainObject(definition.root) ? definition.root : {}
  const rootId =
    typeof existingRoot.id === "string" && existingRoot.id
      ? existingRoot.id
      : "Flowchart1"
  const defKey = definition.id || definition.definitionId || "Workflow1"

  const activities = nodes.map((node) =>
    serializeNodeToActivity(node, defKey, rootId)
  )
  const connections: ElsaConnectionJson[] = edges.map((edge) => ({
    source: { activity: edge.source, port: edge.sourceHandle || "Done" },
    target: { activity: edge.target, port: edge.targetHandle || "In" },
  }))

  const root = buildSerializedRoot({
    existingRoot,
    defKey,
    nodes,
    edges,
    activities,
    connections,
    viewport,
    layoutDirection: options.layoutDirection,
  })
  const { links: _links, ...rest } = definition
  return { ...rest, root }
}
