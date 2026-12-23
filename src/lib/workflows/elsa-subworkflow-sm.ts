import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"

function buildChainConnections(activities: unknown[]) {
  const connections: Array<{
    source: { activity: string; port: string }
    target: { activity: string; port: string }
  }> = []
  for (let i = 0; i < activities.length - 1; i += 1) {
    const prev = activities[i]
    const curr = activities[i + 1]
    if (!isPlainObject(prev) || !isPlainObject(curr)) continue
    if (typeof prev.id !== "string" || typeof curr.id !== "string") continue
    connections.push({
      source: { activity: prev.id, port: "Done" },
      target: { activity: curr.id, port: "In" },
    })
  }
  return connections
}

export function switchContainerKind(
  container: Record<string, unknown>,
  targetKind: "flowchart" | "sequence"
): Record<string, unknown> {
  const activities = Array.isArray(container.activities) ? container.activities : []
  const meta = isPlainObject(container.metadata) ? container.metadata : {}
  const designer = isPlainObject(meta.designer) ? meta.designer : {}
  if (targetKind === "sequence") {
    const { connections: _c, ...rest } = container
    return {
      ...rest,
      type: "Elsa.Sequence",
      activities,
      metadata: { ...meta, designer: { ...designer, layoutDirection: "TB" } },
    }
  }
  const existingConns = Array.isArray(container.connections)
    ? container.connections
    : []
  const connections =
    existingConns.length > 0 ? existingConns : buildChainConnections(activities)
  return {
    ...container,
    type: "Elsa.Flowchart",
    activities,
    connections,
    metadata: { ...meta, designer: { ...designer, layoutDirection: "LR" } },
  }
}

function matchTransitionIndex(transitions: unknown[], nodeId: string): number {
  const prefixMatch = /^sm-edge:(\d+):/.exec(nodeId)
  if (prefixMatch) {
    const parsed = Number(prefixMatch[1])
    if (Number.isInteger(parsed) && parsed >= 0 && parsed < transitions.length) {
      return parsed
    }
  }
  return transitions.findIndex((item) => {
    if (!isPlainObject(item)) return false
    const key =
      typeof item.name === "string" && item.name
        ? item.name
        : `${item.from}->${item.to}`
    return key === nodeId || item.name === nodeId
  })
}

function isTransitionSegment(
  container: Record<string, unknown>,
  seg: SubflowPathSegment
): boolean {
  return (
    seg.ownerKind === "transition" ||
    (seg.slotKey === "action" && Array.isArray(container.transitions))
  )
}

export function readStateMachineSlot(
  container: Record<string, unknown>,
  seg: SubflowPathSegment
): unknown {
  if (isTransitionSegment(container, seg)) {
    const list = Array.isArray(container.transitions) ? container.transitions : []
    const idx = matchTransitionIndex(list, seg.nodeId)
    return idx >= 0 && isPlainObject(list[idx]) ? list[idx][seg.slotKey] : null
  }
  const states = Array.isArray(container.states) ? container.states : []
  const state = states.find((s) => isPlainObject(s) && s.name === seg.nodeId)
  return isPlainObject(state) ? state[seg.slotKey] : null
}

export function writeStateMachineSlot(
  container: Record<string, unknown>,
  seg: SubflowPathSegment,
  value: Record<string, unknown>
): Record<string, unknown> {
  if (isTransitionSegment(container, seg)) {
    const list = Array.isArray(container.transitions)
      ? [...container.transitions]
      : []
    const idx = matchTransitionIndex(list, seg.nodeId)
    if (idx < 0 || !isPlainObject(list[idx])) return container
    list[idx] = { ...list[idx], [seg.slotKey]: value }
    return { ...container, transitions: list }
  }
  const states = Array.isArray(container.states) ? [...container.states] : []
  const idx = states.findIndex((s) => isPlainObject(s) && s.name === seg.nodeId)
  if (idx < 0 || !isPlainObject(states[idx])) return container
  states[idx] = { ...states[idx], [seg.slotKey]: value }
  return { ...container, states }
}
