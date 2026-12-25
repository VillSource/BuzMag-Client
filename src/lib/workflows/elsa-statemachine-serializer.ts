import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import { ensureUniqueActivityTreeIds } from "@/lib/workflows/elsa-multi-kind"
import type {
  ActivityExecutionOverlay,
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaStateMachineStateJson,
  ElsaStateMachineTransitionJson,
} from "@/lib/workflows/workflow-types"

function lookupExec(
  map: Map<string, ActivityExecutionOverlay> | undefined,
  id: string | undefined
): ActivityExecutionOverlay | undefined {
  return id ? map?.get(id) : undefined
}

function lookupStateExec(
  stateExecMap: Map<string, ActivityExecutionOverlay> | undefined,
  executionMap: Map<string, ActivityExecutionOverlay> | undefined,
  stateName: string
): ActivityExecutionOverlay | undefined {
  return lookupExec(stateExecMap, stateName) ?? lookupExec(executionMap, stateName)
}

function lookupSlotExec(
  executionMap: Map<string, ActivityExecutionOverlay> | undefined,
  slot?: ElsaActivityJson | null
): ActivityExecutionOverlay | undefined {
  if (!slot) return undefined
  return lookupExec(executionMap, slot.id) ?? lookupExec(executionMap, slot.nodeId)
}

const EXECUTED_SLOT_STATUSES = new Set(["Completed", "Faulted"])

function isSlotExecuted(exec: ActivityExecutionOverlay | undefined): boolean {
  if (!exec) return false
  return (exec.completedCount ?? 0) > 0 || EXECUTED_SLOT_STATUSES.has(exec.status)
}

export function resolveTransitionExecFlags(
  transition: ElsaStateMachineTransitionJson,
  executionMap?: Map<string, ActivityExecutionOverlay>,
  stateExecMap?: Map<string, ActivityExecutionOverlay>
) {
  if (transition.trigger || transition.action) {
    const trigExec = lookupSlotExec(executionMap, transition.trigger)
    const actExec = lookupSlotExec(executionMap, transition.action)
    return {
      isExecutedPath: isSlotExecuted(trigExec) || isSlotExecuted(actExec),
      isActiveRunningPath:
        trigExec?.status === "Running" || actExec?.status === "Running",
    }
  }
  const srcExec = lookupStateExec(stateExecMap, executionMap, transition.from)
  const dstExec = lookupStateExec(stateExecMap, executionMap, transition.to)
  return {
    isExecutedPath: Boolean(srcExec && dstExec),
    isActiveRunningPath: Boolean(srcExec && dstExec?.status === "Running"),
  }
}

function normalizeOptionalSlot(
  raw: unknown,
  usedIds: Set<string>
): ElsaActivityJson | null {
  if (!isPlainObject(raw)) return null
  return ensureUniqueActivityTreeIds(raw as ElsaActivityJson, usedIds)
}

function serializeStateNode(
  node: ElsaCanvasNode,
  usedIds: Set<string>
): ElsaStateMachineStateJson {
  const stateName = node.data.activity.name?.trim() || node.id
  const prevMeta = isPlainObject(node.data.activity.metadata)
    ? node.data.activity.metadata
    : {}
  const prevDesigner = isPlainObject(prevMeta.designer) ? prevMeta.designer : {}
  return {
    name: stateName,
    entry: normalizeOptionalSlot(node.data.activity.entry, usedIds),
    exit: normalizeOptionalSlot(node.data.activity.exit, usedIds),
    metadata: {
      ...prevMeta,
      designer: {
        ...prevDesigner,
        position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
      },
    },
  }
}

function resolveInitialStateName(
  nodes: ElsaCanvasNode[],
  states: ElsaStateMachineStateJson[],
  nameByNodeId: Map<string, string>,
  prevInitial: unknown
): string | null {
  const explicit = nodes.find((n) => n.data.stateMeta?.isInitial)
  if (explicit) return nameByNodeId.get(explicit.id) ?? null
  const validNames = new Set(states.map((s) => s.name))
  if (typeof prevInitial === "string" && validNames.has(prevInitial)) {
    return prevInitial
  }
  return states[0]?.name ?? null
}

function resolveEndpointName(
  nodeId: string,
  nameByNodeId: Map<string, string>,
  fallback?: string
): string {
  return nameByNodeId.get(nodeId) ?? fallback ?? nodeId
}

function serializeTransitionEdge(
  edge: ElsaCanvasEdge,
  nameByNodeId: Map<string, string>,
  usedIds: Set<string>
): ElsaStateMachineTransitionJson {
  const tr = edge.data?.transition
  const from = resolveEndpointName(edge.source, nameByNodeId, tr?.from)
  const to = resolveEndpointName(edge.target, nameByNodeId, tr?.to)
  if (!tr) {
    return { name: null, displayName: null, from, to, trigger: null, condition: null, action: null }
  }
  const base: ElsaStateMachineTransitionJson = {
    name: tr.name ?? null,
    displayName: tr.displayName ?? null,
    from,
    to,
    trigger: normalizeOptionalSlot(tr.trigger, usedIds),
    condition: tr.condition ?? null,
    action: normalizeOptionalSlot(tr.action, usedIds),
  }
  return tr.metadata ? { ...base, metadata: tr.metadata } : base
}

export function serializeFlowToStateMachineRoot(options: {
  baseRoot: Record<string, unknown>
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
}): Record<string, unknown> {
  const { baseRoot, nodes, edges } = options
  const usedIds = new Set<string>()
  const nameByNodeId = new Map<string, string>()
  const states: ElsaStateMachineStateJson[] = []

  const statePositions: Record<string, { x: number; y: number }> = {}
  for (const node of nodes) {
    const serialized = serializeStateNode(node, usedIds)
    nameByNodeId.set(node.id, serialized.name)
    statePositions[serialized.name] = {
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    }
    states.push(serialized)
  }

  const initialState = resolveInitialStateName(
    nodes,
    states,
    nameByNodeId,
    baseRoot.initialState
  )
  const transitions = edges.map((edge) =>
    serializeTransitionEdge(edge, nameByNodeId, usedIds)
  )

  const prevMeta = isPlainObject(baseRoot.metadata) ? baseRoot.metadata : {}
  const prevDesigner = isPlainObject(prevMeta.designer) ? prevMeta.designer : {}
  const { activities: _a, connections: _c, ...rest } = baseRoot
  return {
    ...rest,
    type: "Elsa.StateMachine",
    initialState,
    states,
    transitions,
    metadata: {
      ...prevMeta,
      designer: {
        ...prevDesigner,
        positions: statePositions,
      },
    },
  }
}
