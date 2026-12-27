import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { DeserializedWorkflowGraph } from "@/lib/workflows/workflow-types"

const CONTAINER_TYPES = new Set([
  "Elsa.Flowchart",
  "Elsa.Sequence",
  "Elsa.StateMachine",
  "Elsa.Container",
])

export interface LocatedActivityTarget {
  path: SubflowPathSegment[]
  nodeId: string
  edgeId?: string
}

interface SlotSearchContext {
  ownerKind: "state" | "transition"
  nodeId: string
  slotKey: string
  targetId: string
  path: SubflowPathSegment[]
  edgeId?: string
}

function isContainerActivity(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    typeof value.type === "string" &&
    CONTAINER_TYPES.has(value.type)
  )
}

function formatSlotLabel(slotKey: string, slotObj: Record<string, unknown>): string {
  const title = slotKey.charAt(0).toUpperCase() + slotKey.slice(1)
  const name = typeof slotObj.name === "string" && slotObj.name.trim() ? slotObj.name.trim() : ""
  return name ? `${title}: ${name}` : title
}

function buildTransitionEdgeId(tr: Record<string, unknown>, idx: number): string {
  const from = typeof tr.from === "string" ? tr.from : ""
  const to = typeof tr.to === "string" ? tr.to : ""
  const name =
    typeof tr.name === "string" && tr.name ? tr.name : `${from}->${to}`
  return `sm-edge:${idx}:${name}`
}

function searchNamedSlot(
  owner: Record<string, unknown>,
  ctx: SlotSearchContext
): LocatedActivityTarget | null {
  const slot = owner[ctx.slotKey]
  if (!isPlainObject(slot)) return null
  if (isContainerActivity(slot)) {
    const nextSeg: SubflowPathSegment = {
      ownerKind: ctx.ownerKind,
      nodeId: ctx.nodeId,
      slotKey: ctx.slotKey,
      label: formatSlotLabel(ctx.slotKey, slot),
    }
    const nextPath = [...ctx.path, nextSeg]
    if (slot.id === ctx.targetId) return { path: nextPath, nodeId: ctx.targetId }
    return searchContainer(slot, ctx.targetId, nextPath)
  }
  if (slot.id !== ctx.targetId) return null
  return ctx.edgeId
    ? { path: ctx.path, nodeId: "", edgeId: ctx.edgeId }
    : { path: ctx.path, nodeId: ctx.nodeId }
}

function searchStatesList(
  states: unknown[],
  targetId: string,
  path: SubflowPathSegment[]
): LocatedActivityTarget | null {
  for (const state of states) {
    if (!isPlainObject(state) || typeof state.name !== "string") continue
    if (state.name === targetId) return { path, nodeId: state.name }
    for (const slotKey of ["entry", "exit"] as const) {
      const hit = searchNamedSlot(state, {
        ownerKind: "state",
        nodeId: state.name,
        slotKey,
        targetId,
        path,
      })
      if (hit) return hit
    }
  }
  return null
}

function searchTransitionsList(
  transitions: unknown[],
  targetId: string,
  path: SubflowPathSegment[]
): LocatedActivityTarget | null {
  for (let i = 0; i < transitions.length; i += 1) {
    const tr = transitions[i]
    if (!isPlainObject(tr)) continue
    const edgeId = buildTransitionEdgeId(tr, i)
    for (const slotKey of ["trigger", "action"] as const) {
      const hit = searchNamedSlot(tr, {
        ownerKind: "transition",
        nodeId: edgeId,
        slotKey,
        targetId,
        path,
        edgeId,
      })
      if (hit) return hit
    }
  }
  return null
}

function searchStateMachine(
  container: Record<string, unknown>,
  targetId: string,
  path: SubflowPathSegment[]
): LocatedActivityTarget | null {
  const states = Array.isArray(container.states) ? container.states : []
  const stateHit = searchStatesList(states, targetId, path)
  if (stateHit) return stateHit
  const transitions = Array.isArray(container.transitions) ? container.transitions : []
  return searchTransitionsList(transitions, targetId, path)
}

function searchActivitySlots(
  activity: Record<string, unknown>,
  targetId: string,
  path: SubflowPathSegment[]
): LocatedActivityTarget | null {
  const actId = typeof activity.id === "string" ? activity.id : ""
  for (const [key, value] of Object.entries(activity)) {
    if (key === "metadata" || key === "customProperties" || !isPlainObject(value) || !isContainerActivity(value)) {
      continue
    }
    const nextSeg: SubflowPathSegment = {
      ownerKind: "activity",
      nodeId: actId,
      slotKey: key,
      label: formatSlotLabel(key, value),
    }
    if (value.id === targetId) return { path: [...path, nextSeg], nodeId: targetId }
    const hit = searchContainer(value, targetId, [...path, nextSeg])
    if (hit) return hit
  }
  return null
}

function searchContainer(
  container: Record<string, unknown>,
  targetId: string,
  path: SubflowPathSegment[]
): LocatedActivityTarget | null {
  if (container.type === "Elsa.StateMachine") {
    return searchStateMachine(container, targetId, path)
  }
  const activities = Array.isArray(container.activities) ? container.activities : []
  for (const item of activities) {
    if (!isPlainObject(item)) continue
    if (item.id === targetId) return { path, nodeId: targetId }
    const nested = searchActivitySlots(item, targetId, path)
    if (nested) return nested
  }
  return null
}

export function locateActivityInWorkflowTree(
  root: unknown,
  targetActivityId: string
): LocatedActivityTarget | null {
  if (!targetActivityId || !isPlainObject(root)) return null
  return searchContainer(root, targetActivityId, [])
}

function pathMatchesPrefix(
  targetPath: SubflowPathSegment[],
  prefix: SubflowPathSegment[]
): boolean {
  if (targetPath.length < prefix.length) return false
  return prefix.every(
    (seg, idx) =>
      targetPath[idx]?.nodeId === seg.nodeId &&
      targetPath[idx]?.slotKey === seg.slotKey
  )
}

function isFaultJournalEvent(entry: { activityId?: string | null; eventName?: string | null }): boolean {
  if (!entry.activityId) return false
  const evt = (entry.eventName ?? "").toLowerCase()
  return evt.includes("fault") || evt.includes("error")
}

export function collectFaultedActivityIds(options: {
  executionMap: Map<string, { status?: string }>
  incidents?: Array<{ activityId?: string | null }> | null
  journal?: Array<{ activityId?: string | null; eventName?: string | null }> | null
}): Set<string> {
  const ids = new Set<string>()
  for (const [key, overlay] of options.executionMap.entries()) {
    if (overlay.status === "Faulted") ids.add(key)
  }
  for (const inc of options.incidents ?? []) {
    if (inc.activityId) ids.add(inc.activityId)
  }
  for (const entry of options.journal ?? []) {
    if (isFaultJournalEvent(entry)) ids.add(entry.activityId as string)
  }
  return ids
}

export function applyFaultMarkersToGraph(
  graph: DeserializedWorkflowGraph,
  faults: { faultedNodeIds: Set<string>; faultedEdgeIds: Set<string> }
) {
  for (const node of graph.nodes) {
    if (!faults.faultedNodeIds.has(node.id)) continue
    const prev = node.data.execution
    node.data.execution = prev
      ? { ...prev, status: "Faulted", faultCount: Math.max(1, prev.faultCount) }
      : { activityId: node.id, status: "Faulted", executionCount: 1, faultCount: 1, hasBookmarks: false }
    if (node.data.stateMeta) node.data.stateMeta.isDimmed = false
  }
  for (const edge of graph.edges) {
    if (!faults.faultedEdgeIds.has(edge.id)) continue
    edge.data = { ...edge.data, hasFaultedSubflow: true, isExecutedPath: true }
  }
}

export function collectFaultedParentsAtPath(options: {
  root: unknown
  currentPath: SubflowPathSegment[]
  faultedIds: Iterable<string>
}): { faultedNodeIds: Set<string>; faultedEdgeIds: Set<string> } {
  const { root, currentPath, faultedIds } = options
  const faultedNodeIds = new Set<string>()
  const faultedEdgeIds = new Set<string>()
  if (!isPlainObject(root)) return { faultedNodeIds, faultedEdgeIds }

  for (const faultId of faultedIds) {
    const located = locateActivityInWorkflowTree(root, faultId)
    if (!located || !pathMatchesPrefix(located.path, currentPath)) continue
    const nextSeg = located.path[currentPath.length]
    if (nextSeg) {
      if (nextSeg.ownerKind === "transition") faultedEdgeIds.add(nextSeg.nodeId)
      else faultedNodeIds.add(nextSeg.nodeId)
      continue
    }
    if (located.edgeId) faultedEdgeIds.add(located.edgeId)
    else if (located.nodeId) faultedNodeIds.add(located.nodeId)
  }

  return { faultedNodeIds, faultedEdgeIds }
}
