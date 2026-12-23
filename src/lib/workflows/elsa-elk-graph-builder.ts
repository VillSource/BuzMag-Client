import type { ElkExtendedEdge, ElkNode, ElkPort } from "elkjs"
import type { NodeDimensions, Point2D } from "@/lib/workflows/elsa-layout-helpers"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaEdgeRouteData,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

const LAYOUT_MARGIN = 48

function makeInPortId(nodeId: string, handle: string): string {
  return `${nodeId}::in::${handle}`
}

function makeOutPortId(nodeId: string, handle: string): string {
  return `${nodeId}::out::${handle}`
}

function buildOutputPortCoords(options: {
  index: number
  count: number
  dim: NodeDimensions
  isHorizontal: boolean
}): Point2D {
  const { index, count, dim, isHorizontal } = options
  if (isHorizontal) {
    if (count === 1) return { x: dim.width, y: Math.round(dim.height / 2) }
    const y = Math.min(dim.height - 14, 46 + index * 26)
    return { x: dim.width, y }
  }
  const slotWidth = dim.width / Math.max(1, count)
  return { x: Math.round((index + 0.5) * slotWidth), y: dim.height }
}

function buildNodePorts(
  node: ElsaCanvasNode,
  dim: NodeDimensions,
  direction: WorkflowLayoutDirection
): ElkPort[] {
  const isHorizontal = direction === "LR"
  const inSide = isHorizontal ? "WEST" : "NORTH"
  const outSide = isHorizontal ? "EAST" : "SOUTH"
  const ports: ElkPort[] = []

  if (node.data.hasTargetPort) {
    ports.push({
      id: makeInPortId(node.id, "In"),
      x: isHorizontal ? 0 : Math.round(dim.width / 2),
      y: isHorizontal ? Math.round(dim.height / 2) : 0,
      layoutOptions: { "elk.port.side": inSide },
    })
  }

  const outPorts =
    node.data.outputPorts.length > 0
      ? node.data.outputPorts
      : [{ name: "Done", displayName: "Done" }]

  outPorts.forEach((port, index) => {
    const coords = buildOutputPortCoords({
      index,
      count: outPorts.length,
      dim,
      isHorizontal,
    })
    ports.push({
      id: makeOutPortId(node.id, port.name),
      x: coords.x,
      y: coords.y,
      layoutOptions: { "elk.port.side": outSide },
    })
  })

  return ports
}

export function buildElkGraphInput(options: {
  orderedNodes: ElsaCanvasNode[]
  orderedEdges: ElsaCanvasEdge[]
  dimensions: Map<string, NodeDimensions>
  direction: WorkflowLayoutDirection
}): ElkNode {
  const { orderedNodes, orderedEdges, dimensions, direction } = options
  const isHorizontal = direction === "LR"
  const knownPortIds = new Set<string>()

  const children: ElkNode[] = orderedNodes.map((node) => {
    const dim = dimensions.get(node.id) ?? { width: 256, height: 96 }
    const ports = buildNodePorts(node, dim, direction)
    for (const p of ports) knownPortIds.add(p.id)
    return {
      id: node.id,
      width: dim.width,
      height: dim.height,
      ports,
      layoutOptions: { "elk.portConstraints": "FIXED_POS" },
    }
  })

  const edges: ElkExtendedEdge[] = orderedEdges.map((edge) => {
    const srcPort = makeOutPortId(edge.source, edge.sourceHandle || "Done")
    const dstPort = makeInPortId(edge.target, edge.targetHandle || "In")
    return {
      id: edge.id,
      sources: [knownPortIds.has(srcPort) ? srcPort : edge.source],
      targets: [knownPortIds.has(dstPort) ? dstPort : edge.target],
    }
  })

  return {
    id: "workflow-root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": isHorizontal ? "RIGHT" : "DOWN",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
      "elk.layered.crossingMinimization.greedySwitch.type": "TWO_SIDED",
      "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
      "elk.layered.nodePlacement.bk.fixedAlignment": "BALANCED",
      "elk.layered.considerModelOrder.strategy": "PREFER_EDGES",
      "elk.layered.mergeEdges": "false",
      "elk.spacing.nodeNode": isHorizontal ? "72" : "88",
      "elk.layered.spacing.nodeNodeBetweenLayers": isHorizontal ? "148" : "136",
      "elk.spacing.edgeNode": "44",
      "elk.spacing.edgeEdge": "28",
      "elk.layered.spacing.edgeNodeBetweenLayers": "44",
      "elk.layered.spacing.edgeEdgeBetweenLayers": "28",
      "elk.spacing.portPort": "18",
      "elk.padding": "[top=48,left=48,bottom=48,right=48]",
    },
    children,
    edges,
  }
}

export function extractElkEdgeRoutes(
  laidOutEdges: ElkExtendedEdge[] | undefined
): Map<string, ElsaEdgeRouteData> {
  const routes = new Map<string, ElsaEdgeRouteData>()
  for (const edge of laidOutEdges ?? []) {
    const section = edge.sections?.[0]
    if (!section) continue
    routes.set(edge.id, {
      source: {
        x: Math.round(section.startPoint.x),
        y: Math.round(section.startPoint.y),
      },
      target: {
        x: Math.round(section.endPoint.x),
        y: Math.round(section.endPoint.y),
      },
      bendPoints: (section.bendPoints ?? []).map((pt) => ({
        x: Math.round(pt.x),
        y: Math.round(pt.y),
      })),
    })
  }
  return routes
}

export function computeOriginShift(positions: Map<string, Point2D>): Point2D {
  if (positions.size === 0) return { x: 0, y: 0 }
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  for (const pos of positions.values()) {
    minX = Math.min(minX, pos.x)
    minY = Math.min(minY, pos.y)
  }
  return {
    x: minX < LAYOUT_MARGIN ? Math.round(LAYOUT_MARGIN - minX) : 0,
    y: minY < LAYOUT_MARGIN ? Math.round(LAYOUT_MARGIN - minY) : 0,
  }
}

export function shiftEdgeRoute(
  route: ElsaEdgeRouteData | undefined,
  shift: Point2D
): ElsaEdgeRouteData | undefined {
  if (!route) return undefined
  if (shift.x === 0 && shift.y === 0) return route
  return {
    source: { x: route.source.x + shift.x, y: route.source.y + shift.y },
    target: { x: route.target.x + shift.x, y: route.target.y + shift.y },
    bendPoints: route.bendPoints.map((pt) => ({
      x: pt.x + shift.x,
      y: pt.y + shift.y,
    })),
  }
}
