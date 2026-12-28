import { getSmoothStepPath, Position } from "@xyflow/react"
import type { ElsaEdgeRouteData } from "@/lib/workflows/workflow-types"

export interface WorkflowEdgePathInput {
  sourceX: number
  sourceY: number
  targetX: number
  targetY: number
  sourcePosition: Position
  targetPosition: Position
  portIndex?: number
  portCount?: number
  isStateTransition?: boolean
  elkRoute?: ElsaEdgeRouteData
}

export interface WorkflowEdgePathResult {
  path: string
  labelX: number
  labelY: number
}

interface Waypoint {
  x: number
  y: number
}

const CORNER_RADIUS = 12
const MAX_ELK_DRIFT_PX = 28

function dedupeWaypoints(points: Waypoint[]): Waypoint[] {
  const result: Waypoint[] = []
  for (const pt of points) {
    const prev = result.at(-1)
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1) {
      result.push(pt)
    }
  }
  return result
}

function buildRoundedPolyline(rawPoints: Waypoint[], radius: number): string {
  const points = dedupeWaypoints(rawPoints)
  if (points.length < 2) return ""
  const parts: string[] = [`M ${points[0].x} ${points[0].y}`]

  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]

    const dx1 = curr.x - prev.x
    const dy1 = curr.y - prev.y
    const dx2 = next.x - curr.x
    const dy2 = next.y - curr.y
    const len1 = Math.hypot(dx1, dy1)
    const len2 = Math.hypot(dx2, dy2)

    if (len1 === 0 || len2 === 0) continue

    const r = Math.min(radius, len1 / 2, len2 / 2)
    const startX = curr.x - (dx1 / len1) * r
    const startY = curr.y - (dy1 / len1) * r
    const endX = curr.x + (dx2 / len2) * r
    const endY = curr.y + (dy2 / len2) * r

    parts.push(`L ${startX} ${startY}`, `Q ${curr.x} ${curr.y} ${endX} ${endY}`)
  }

  const last = points.at(-1)
  if (last) {
    parts.push(`L ${last.x} ${last.y}`)
  }
  return parts.join(" ")
}

function findLongestSegmentMidpoint(points: Waypoint[]): Waypoint {
  let bestMid: Waypoint = points[0] ?? { x: 0, y: 0 }
  let bestLen = -1
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i]
    const b = points[i + 1]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (len > bestLen) {
      bestLen = len
      bestMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
  }
  return bestMid
}

function isVerticalPosition(pos: Position): boolean {
  return pos === Position.Top || pos === Position.Bottom
}

function isParallelStateEdge(input: WorkflowEdgePathInput): boolean {
  return Boolean(input.isStateTransition && (input.portCount ?? 1) > 1)
}

function tryBuildElkRoutePath(input: WorkflowEdgePathInput): WorkflowEdgePathResult | null {
  const { elkRoute, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = input
  if (!elkRoute) return null

  const srcDrift = Math.hypot(sourceX - elkRoute.source.x, sourceY - elkRoute.source.y)
  const dstDrift = Math.hypot(targetX - elkRoute.target.x, targetY - elkRoute.target.y)
  if (srcDrift > MAX_ELK_DRIFT_PX || dstDrift > MAX_ELK_DRIFT_PX) return null

  const bends = elkRoute.bendPoints.map((pt) => ({ x: pt.x, y: pt.y }))
  if (bends.length === 0) {
    const aligned = Math.abs(sourceX - targetX) <= 2 || Math.abs(sourceY - targetY) <= 2
    if (!aligned) return null
  } else {
    if (isVerticalPosition(sourcePosition)) bends[0].x = sourceX
    else bends[0].y = sourceY

    const lastIdx = bends.length - 1
    if (isVerticalPosition(targetPosition)) bends[lastIdx].x = targetX
    else bends[lastIdx].y = targetY
  }

  const points: Waypoint[] = [{ x: sourceX, y: sourceY }, ...bends, { x: targetX, y: targetY }]
  const label = findLongestSegmentMidpoint(points)
  return {
    path: buildRoundedPolyline(points, CORNER_RADIUS),
    labelX: label.x,
    labelY: label.y,
  }
}

function buildHorizontalLoopPath(
  input: WorkflowEdgePathInput,
  stagger: number
): WorkflowEdgePathResult {
  const { sourceX, sourceY, targetX, targetY } = input
  const exitX = sourceX + 36
  const enterX = targetX - 36
  const routeAbove = sourceY <= targetY
  const clearance = 92 + stagger
  const laneY = routeAbove
    ? Math.min(sourceY, targetY) - clearance
    : Math.max(sourceY, targetY) + clearance

  const points: Waypoint[] = [
    { x: sourceX, y: sourceY },
    { x: exitX, y: sourceY },
    { x: exitX, y: laneY },
    { x: enterX, y: laneY },
    { x: enterX, y: targetY },
    { x: targetX, y: targetY },
  ]

  return {
    path: buildRoundedPolyline(points, CORNER_RADIUS),
    labelX: (exitX + enterX) / 2,
    labelY: laneY,
  }
}

function buildVerticalLoopPath(
  input: WorkflowEdgePathInput,
  stagger: number
): WorkflowEdgePathResult {
  const { sourceX, sourceY, targetX, targetY } = input
  const exitY = sourceY + 32
  const enterY = targetY - 32
  const routeLeft = sourceX < targetX
  const laneX = routeLeft
    ? Math.min(sourceX, targetX) - 176 - stagger
    : Math.max(sourceX, targetX) + 176 + stagger

  const points: Waypoint[] = [
    { x: sourceX, y: sourceY },
    { x: sourceX, y: exitY },
    { x: laneX, y: exitY },
    { x: laneX, y: enterY },
    { x: targetX, y: enterY },
    { x: targetX, y: targetY },
  ]

  return {
    path: buildRoundedPolyline(points, CORNER_RADIUS),
    labelX: laneX,
    labelY: (exitY + enterY) / 2,
  }
}

function computeStaggeredStepPosition(portIndex?: number, portCount?: number): number {
  if (!portCount || portCount <= 1 || portIndex === undefined) {
    return 0.5
  }
  const normalized = portIndex / Math.max(1, portCount - 1) - 0.5
  return Math.max(0.28, Math.min(0.68, 0.46 + normalized * 0.24))
}

function buildParallelCurvePath(input: WorkflowEdgePathInput): WorkflowEdgePathResult {
  const { sourceX, sourceY, targetX, targetY, portIndex = 0, portCount = 1 } = input
  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const len = Math.hypot(dx, dy)
  const midX = (sourceX + targetX) / 2
  const midY = (sourceY + targetY) / 2
  if (len < 1) {
    return { path: `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`, labelX: midX, labelY: midY }
  }
  const nx = -dy / len
  const ny = dx / len
  const centered = portIndex - (portCount - 1) / 2
  const labelGap = Math.abs(ny) >= Math.abs(nx) ? 44 : 132
  const ctrlOffset = centered * labelGap * 2
  const cx = midX + nx * ctrlOffset
  const cy = midY + ny * ctrlOffset
  return {
    path: `M ${sourceX} ${sourceY} Q ${cx} ${cy} ${targetX} ${targetY}`,
    labelX: midX + nx * ctrlOffset * 0.5,
    labelY: midY + ny * ctrlOffset * 0.5,
  }
}

function resolveLoopPath(input: WorkflowEdgePathInput): WorkflowEdgePathResult | null {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = input
  const stagger = (input.portIndex ?? 0) * (input.isStateTransition ? 42 : 24)
  if (
    sourcePosition === Position.Right &&
    targetPosition === Position.Left &&
    targetX <= sourceX + 16
  ) {
    return buildHorizontalLoopPath(input, stagger)
  }
  if (
    sourcePosition === Position.Bottom &&
    targetPosition === Position.Top &&
    targetY <= sourceY + 16
  ) {
    return buildVerticalLoopPath(input, stagger)
  }
  return null
}

export function buildWorkflowEdgePath(input: WorkflowEdgePathInput): WorkflowEdgePathResult {
  const isParallel = isParallelStateEdge(input)
  if (!isParallel) {
    const elkRouted = tryBuildElkRoutePath(input)
    if (elkRouted) return elkRouted
  }
  const { sourceX, sourceY, targetX, targetY } = input
  if (sourceX === targetX && sourceY === targetY) {
    return {
      path: `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`,
      labelX: sourceX,
      labelY: sourceY,
    }
  }
  const loopPath = resolveLoopPath(input)
  if (loopPath) return loopPath
  if (isParallel) return buildParallelCurvePath(input)

  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX: input.sourceX,
    sourceY: input.sourceY,
    sourcePosition: input.sourcePosition,
    targetX: input.targetX,
    targetY: input.targetY,
    targetPosition: input.targetPosition,
    borderRadius: CORNER_RADIUS,
    offset: 28,
    stepPosition: computeStaggeredStepPosition(input.portIndex, input.portCount),
  })
  return { path, labelX, labelY }
}
