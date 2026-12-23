import { Position } from "@xyflow/react"
import type { ELK } from "elkjs"
import {
  buildElkGraphInput,
  computeOriginShift,
  extractElkEdgeRoutes,
  shiftEdgeRoute,
} from "@/lib/workflows/elsa-elk-graph-builder"
import {
  computeOrphanPositions,
  type NodeDimensions,
  orderConnectedGraph,
  type Point2D,
  resolveNodeDimensions,
} from "@/lib/workflows/elsa-layout-helpers"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaEdgeRouteData,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export interface ElkLayoutResult {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
}

let elkInstancePromise: Promise<ELK> | null = null

async function getElkInstance(): Promise<ELK> {
  if (!elkInstancePromise) {
    elkInstancePromise = import("elkjs/lib/elk.bundled.js").then((mod) => {
      const ElkCtor = mod.default as unknown as new () => ELK
      return new ElkCtor()
    })
  }
  return elkInstancePromise
}

export function normalizeLayoutDirection(
  value: unknown
): WorkflowLayoutDirection {
  return value === "TB" ? "TB" : "LR"
}

export function orientNode(
  node: ElsaCanvasNode,
  direction: WorkflowLayoutDirection
): ElsaCanvasNode {
  const isHorizontal = direction === "LR"
  return {
    ...node,
    targetPosition: isHorizontal ? Position.Left : Position.Top,
    sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
  }
}

export function orientNodes(
  nodes: ElsaCanvasNode[],
  direction: WorkflowLayoutDirection
): ElsaCanvasNode[] {
  return nodes.map((node) => orientNode(node, direction))
}

async function runElkOnConnected(options: {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  dimensions: Map<string, NodeDimensions>
  direction: WorkflowLayoutDirection
}): Promise<{
  positions: Map<string, Point2D>
  routes: Map<string, ElsaEdgeRouteData>
}> {
  const { nodes, edges, dimensions, direction } = options
  const positions = new Map<string, Point2D>()
  if (nodes.length === 0) return { positions, routes: new Map() }

  const { orderedNodes, orderedEdges } = orderConnectedGraph(nodes, edges)
  const elk = await getElkInstance()
  const laidOut = await elk.layout(
    buildElkGraphInput({ orderedNodes, orderedEdges, dimensions, direction })
  )

  for (const child of laidOut.children ?? []) {
    if (typeof child.x !== "number" || typeof child.y !== "number") continue
    positions.set(child.id, { x: Math.round(child.x), y: Math.round(child.y) })
  }

  return { positions, routes: extractElkEdgeRoutes(laidOut.edges) }
}

function applyNodePosition(
  node: ElsaCanvasNode,
  nextPosition: Point2D,
  direction: WorkflowLayoutDirection
): ElsaCanvasNode {
  return {
    ...orientNode(node, direction),
    position: nextPosition,
    data: {
      ...node.data,
      activity: {
        ...node.data.activity,
        metadata: {
          ...node.data.activity.metadata,
          designer: {
            ...node.data.activity.metadata?.designer,
            position: nextPosition,
          },
        },
      },
    },
  }
}

export async function applyElkLayout(
  nodes: ElsaCanvasNode[],
  edges: ElsaCanvasEdge[],
  direction: WorkflowLayoutDirection = "LR"
): Promise<ElkLayoutResult> {
  if (nodes.length === 0) return { nodes, edges }

  const nodeIds = new Set(nodes.map((n) => n.id))
  const validEdges = edges.filter(
    (e) => nodeIds.has(e.source) && nodeIds.has(e.target) && e.source !== e.target
  )
  const connectedIds = new Set<string>()
  for (const edge of validEdges) {
    connectedIds.add(edge.source)
    connectedIds.add(edge.target)
  }

  const dimensions = new Map(
    nodes.map((node) => [node.id, resolveNodeDimensions(node, direction)])
  )
  const connectedNodes = nodes.filter((n) => connectedIds.has(n.id))
  const orphanNodes = nodes.filter((n) => !connectedIds.has(n.id))

  const { positions: connectedPositions, routes } = await runElkOnConnected({
    nodes: connectedNodes,
    edges: validEdges,
    dimensions,
    direction,
  })
  const orphanPositions = computeOrphanPositions({
    orphans: orphanNodes,
    dimensions,
    connectedPositions,
    direction,
  })

  const merged = new Map([...connectedPositions, ...orphanPositions])
  const shift = computeOriginShift(merged)

  const laidOutNodes = nodes.map((node) => {
    const rawPos = merged.get(node.id) ?? node.position
    return applyNodePosition(
      node,
      { x: rawPos.x + shift.x, y: rawPos.y + shift.y },
      direction
    )
  })

  const laidOutEdges = edges.map((edge) => ({
    ...edge,
    data: {
      ...edge.data,
      elkRoute: shiftEdgeRoute(routes.get(edge.id), shift),
    },
  }))

  return { nodes: laidOutNodes, edges: laidOutEdges }
}
