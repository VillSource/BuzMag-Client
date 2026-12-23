import { Position } from "@xyflow/react"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export interface NodeDimensions {
  width: number
  height: number
}

export interface Point2D {
  x: number
  y: number
}

const GRID_STEP = 16
const ORPHAN_COLUMNS = 4
const LAYOUT_MARGIN = 48

export function snapToGrid(value: number): number {
  return Math.round(value / GRID_STEP) * GRID_STEP
}

function estimateActivityHeight(
  node: ElsaCanvasNode,
  direction: WorkflowLayoutDirection
): number {
  const portCount = node.data.outputPorts.length
  const baseHeight = 88
  const lrExtra = direction === "LR" && portCount > 2 ? (portCount - 2) * 24 : 0
  const tbPortBar = direction === "TB" && portCount > 1 ? 28 : 0
  const execFooter = node.data.execution ? 32 : 0
  return baseHeight + lrExtra + tbPortBar + execFooter
}

function readMeasuredIfAligned(
  node: ElsaCanvasNode,
  direction: WorkflowLayoutDirection
): NodeDimensions | null {
  const isHorizontalNow = node.sourcePosition !== Position.Bottom
  if ((direction === "LR") !== isHorizontalNow) return null
  const width = node.measured?.width
  const height = node.measured?.height
  if (!width || !height) return null
  return { width: Math.ceil(width), height: Math.ceil(height) }
}

const FIXED_DIMENSIONS_BY_TYPE: Record<string, NodeDimensions> = {
  elsaSequenceStep: { width: 296, height: 98 },
  elsaState: { width: 276, height: 136 },
}

export function resolveNodeDimensions(
  node: ElsaCanvasNode,
  direction: WorkflowLayoutDirection
): NodeDimensions {
  const measured = readMeasuredIfAligned(node, direction)
  if (measured) return measured
  const fixed = FIXED_DIMENSIONS_BY_TYPE[String(node.type ?? "")]
  if (fixed) return fixed
  return { width: 256, height: estimateActivityHeight(node, direction) }
}

function resolvePortOrderIndex(
  node: ElsaCanvasNode | undefined,
  handleId: string | null | undefined
): number {
  if (!node || !handleId) return Number.MAX_SAFE_INTEGER
  const idx = node.data.outputPorts.findIndex((p) => p.name === handleId)
  return idx >= 0 ? idx : Number.MAX_SAFE_INTEGER
}

function sortOutgoingEdges(
  sourceNode: ElsaCanvasNode | undefined,
  edges: ElsaCanvasEdge[]
): ElsaCanvasEdge[] {
  return edges.toSorted((a, b) => {
    const idxDiff =
      resolvePortOrderIndex(sourceNode, a.sourceHandle) -
      resolvePortOrderIndex(sourceNode, b.sourceHandle)
    if (idxDiff !== 0) return idxDiff
    return a.target.localeCompare(b.target)
  })
}

export function orderConnectedGraph(
  nodes: ElsaCanvasNode[],
  edges: ElsaCanvasEdge[]
): { orderedNodes: ElsaCanvasNode[]; orderedEdges: ElsaCanvasEdge[] } {
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const inDegree = new Map<string, number>()
  const outgoing = new Map<string, ElsaCanvasEdge[]>()

  for (const node of nodes) {
    inDegree.set(node.id, 0)
    outgoing.set(node.id, [])
  }
  for (const edge of edges) {
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1)
    outgoing.get(edge.source)?.push(edge)
  }

  const roots = nodes
    .filter((n) => (inDegree.get(n.id) ?? 0) === 0)
    .toSorted(
      (a, b) =>
        Number(b.data.canStartWorkflow) - Number(a.data.canStartWorkflow)
    )

  const visited = new Set<string>()
  const orderedNodes: ElsaCanvasNode[] = []
  const orderedEdges: ElsaCanvasEdge[] = []

  const visitQueue = (seeds: ElsaCanvasNode[]) => {
    const queue = [...seeds]
    while (queue.length > 0) {
      const current = queue.shift()
      if (!current || visited.has(current.id)) continue
      visited.add(current.id)
      orderedNodes.push(current)

      const sorted = sortOutgoingEdges(current, outgoing.get(current.id) ?? [])
      for (const edge of sorted) {
        orderedEdges.push(edge)
        const target = nodeById.get(edge.target)
        if (target && !visited.has(target.id)) queue.push(target)
      }
    }
  }

  visitQueue(roots)
  const remaining = nodes.filter((n) => !visited.has(n.id))
  if (remaining.length > 0) visitQueue(remaining)

  return { orderedNodes, orderedEdges }
}

export function computeOrphanPositions(options: {
  orphans: ElsaCanvasNode[]
  dimensions: Map<string, NodeDimensions>
  connectedPositions: Map<string, Point2D>
  direction: WorkflowLayoutDirection
}): Map<string, Point2D> {
  const { orphans, dimensions, connectedPositions, direction } = options
  const result = new Map<string, Point2D>()
  if (orphans.length === 0) return result

  let originX = LAYOUT_MARGIN
  let originY = LAYOUT_MARGIN

  if (connectedPositions.size > 0) {
    let minX = Number.POSITIVE_INFINITY
    let minY = Number.POSITIVE_INFINITY
    let maxX = Number.NEGATIVE_INFINITY
    let maxY = Number.NEGATIVE_INFINITY

    for (const [id, pos] of connectedPositions) {
      const dim = dimensions.get(id) ?? { width: 256, height: 96 }
      minX = Math.min(minX, pos.x)
      minY = Math.min(minY, pos.y)
      maxX = Math.max(maxX, pos.x + dim.width)
      maxY = Math.max(maxY, pos.y + dim.height)
    }

    if (direction === "LR") {
      originX = snapToGrid(minX)
      originY = snapToGrid(maxY + 96)
    } else {
      originX = snapToGrid(maxX + 96)
      originY = snapToGrid(minY)
    }
  }

  const colWidth = 312
  const rowHeight = 144

  orphans.forEach((node, index) => {
    const col = index % ORPHAN_COLUMNS
    const row = Math.floor(index / ORPHAN_COLUMNS)
    result.set(node.id, {
      x: snapToGrid(originX + col * colWidth),
      y: snapToGrid(originY + row * rowHeight),
    })
  })

  return result
}

export function normalizeLayoutOrigin(
  positions: Map<string, Point2D>
): Map<string, Point2D> {
  if (positions.size === 0) return positions
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  for (const pos of positions.values()) {
    minX = Math.min(minX, pos.x)
    minY = Math.min(minY, pos.y)
  }
  const shiftX = minX < LAYOUT_MARGIN ? LAYOUT_MARGIN - minX : 0
  const shiftY = minY < LAYOUT_MARGIN ? LAYOUT_MARGIN - minY : 0
  if (shiftX === 0 && shiftY === 0) return positions

  const normalized = new Map<string, Point2D>()
  for (const [id, pos] of positions) {
    normalized.set(id, {
      x: Math.round(pos.x + shiftX),
      y: Math.round(pos.y + shiftY),
    })
  }
  return normalized
}
