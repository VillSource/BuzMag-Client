import { MarkerType } from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import {
  normalizeLayoutDirection,
  orientNodes,
} from "@/lib/workflows/elsa-elk-layout"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import { formatTransitionLabel } from "@/lib/workflows/elsa-multi-kind"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"
import { resolveTransitionExecFlags } from "@/lib/workflows/elsa-statemachine-serializer"
import type {
  ActivityExecutionOverlay,
  DeserializedWorkflowGraph,
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaStateMachineStateJson,
  ElsaStateMachineTransitionJson,
  ElsaWrappedInput,
} from "@/lib/workflows/workflow-types"

export { serializeFlowToStateMachineRoot } from "@/lib/workflows/elsa-statemachine-serializer"

function getDesignerPositionObj(meta: unknown): Record<string, unknown> | null {
  if (!isPlainObject(meta) || !isPlainObject(meta.designer)) return null
  return isPlainObject(meta.designer.position) ? meta.designer.position : null
}

function toValidPosition(pos: unknown): { x: number; y: number } | null {
  if (
    isPlainObject(pos) &&
    typeof pos.x === "number" &&
    typeof pos.y === "number" &&
    Number.isFinite(pos.x) &&
    Number.isFinite(pos.y)
  ) {
    return { x: pos.x, y: pos.y }
  }
  return null
}

function getRootStatePosition(
  rootDesigner: Record<string, unknown> | null,
  stateName: string
): { x: number; y: number } | null {
  if (!rootDesigner || !isPlainObject(rootDesigner.positions)) return null
  return toValidPosition(rootDesigner.positions[stateName])
}

function readDesignerPos(options: {
  meta: unknown
  rootDesigner: Record<string, unknown> | null
  stateName: string
  idx: number
}): { x: number; y: number } {
  const fromState = toValidPosition(getDesignerPositionObj(options.meta))
  if (fromState) return fromState
  const fromRoot = getRootStatePosition(options.rootDesigner, options.stateName)
  if (fromRoot) return fromRoot
  return { x: 100 + (options.idx % 3) * 340, y: 120 + Math.floor(options.idx / 3) * 200 }
}

function normalizeConditionInput(raw: unknown): ElsaWrappedInput | null {
  if (typeof raw === "boolean") {
    return { typeName: "Boolean", expression: { type: "Literal", value: String(raw) } }
  }
  if (!isPlainObject(raw)) return null
  if (isPlainObject(raw.expression)) {
    const expr = raw.expression
    return {
      typeName: typeof raw.typeName === "string" ? raw.typeName : "Boolean",
      expression: {
        type: typeof expr.type === "string" ? expr.type : "JavaScript",
        value: expr.value ?? "true",
      },
    }
  }
  if (typeof raw.type === "string") {
    return { typeName: "Boolean", expression: { type: raw.type, value: raw.value ?? "true" } }
  }
  return null
}

function readTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed || null
}

function readRawStates(rawRoot: Record<string, unknown>): ElsaStateMachineStateJson[] {
  let rawList: unknown[] = []
  if (Array.isArray(rawRoot.states)) rawList = rawRoot.states
  else if (Array.isArray(rawRoot.activities)) rawList = rawRoot.activities

  return rawList.filter(isPlainObject).map((item, idx) => ({
    name: readTrimmedString(item.name) ?? `State${idx + 1}`,
    entry: isPlainObject(item.entry) ? (item.entry as ElsaActivityJson) : null,
    exit: isPlainObject(item.exit) ? (item.exit as ElsaActivityJson) : null,
    isInitial: Boolean(item.isInitial),
    metadata: isPlainObject(item.metadata) ? item.metadata : undefined,
  }))
}

function toTransitionJson(item: Record<string, unknown>): ElsaStateMachineTransitionJson {
  return {
    name: readTrimmedString(item.name),
    displayName: readTrimmedString(item.displayName),
    from: readTrimmedString(item.from ?? item.source ?? item.sourceState) ?? "",
    to: readTrimmedString(item.to ?? item.target ?? item.targetState) ?? "",
    trigger: isPlainObject(item.trigger) ? (item.trigger as ElsaActivityJson) : null,
    condition: normalizeConditionInput(item.condition),
    action: isPlainObject(item.action) ? (item.action as ElsaActivityJson) : null,
    metadata: isPlainObject(item.metadata) ? item.metadata : undefined,
  }
}

function resolveStateExecution(options: {
  state: ElsaStateMachineStateJson
  currentState?: string
  executionMap?: Map<string, ActivityExecutionOverlay>
}): ActivityExecutionOverlay | undefined {
  const { state, currentState, executionMap } = options
  if (!executionMap) return undefined
  const found =
    executionMap.get(state.name) ??
    (state.entry?.id ? executionMap.get(state.entry.id) : undefined) ??
    (state.exit?.id ? executionMap.get(state.exit.id) : undefined)
  if (found) return found
  if (currentState !== state.name) return undefined
  return {
    activityId: state.name,
    status: "Running",
    executionCount: 1,
    hasBookmarks: true,
    faultCount: 0,
  }
}

export function buildStateTransitionEdge(options: {
  edgeId: string
  transition: ElsaStateMachineTransitionJson
  pairIndex: number
  pairCount: number
  readOnly: boolean
  executionMap?: Map<string, ActivityExecutionOverlay>
  stateExecMap?: Map<string, ActivityExecutionOverlay>
}): ElsaCanvasEdge {
  const { edgeId, transition, pairIndex, pairCount, readOnly, executionMap, stateExecMap } = options
  const { isExecutedPath, isActiveRunningPath } = resolveTransitionExecFlags(
    transition,
    executionMap,
    stateExecMap
  )

  return {
    id: edgeId,
    source: transition.from,
    target: transition.to,
    sourceHandle: "Done",
    targetHandle: "In",
    type: "elsaEdge",
    animated: isActiveRunningPath,
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
    data: {
      portLabel: formatTransitionLabel(transition),
      showPortLabel: true,
      portIndex: pairIndex,
      portCount: pairCount,
      readOnly,
      isExecutedPath,
      isActiveRunningPath,
      isStateTransition: true,
      transition,
      hasTrigger: Boolean(transition.trigger),
      hasCondition: Boolean(transition.condition),
      hasAction: Boolean(transition.action),
    },
  }
}

function buildStateStats(transitions: ElsaStateMachineTransitionJson[]) {
  const outboundCounts = new Map<string, number>()
  const pairCounts = new Map<string, number>()
  for (const tr of transitions) {
    outboundCounts.set(tr.from, (outboundCounts.get(tr.from) ?? 0) + 1)
    const pairKey = `${tr.from}->${tr.to}`
    pairCounts.set(pairKey, (pairCounts.get(pairKey) ?? 0) + 1)
  }
  return { outboundCounts, pairCounts }
}

export function deserializeStateMachineToFlow(options: {
  rawRoot: Record<string, unknown>
  descriptorMap: Map<string, ActivityDescriptor>
  executionMap?: Map<string, ActivityExecutionOverlay>
  readOnly: boolean
}): DeserializedWorkflowGraph {
  const { rawRoot, descriptorMap, executionMap, readOnly } = options
  const states = readRawStates(rawRoot)
  const rawTrans = Array.isArray(rawRoot.transitions) ? rawRoot.transitions : []
  const stateNames = new Set(states.map((s) => s.name))
  const validTransitions = rawTrans
    .filter(isPlainObject)
    .map(toTransitionJson)
    .filter((t) => stateNames.has(t.from) && stateNames.has(t.to))
  const { outboundCounts, pairCounts } = buildStateStats(validTransitions)
  const initialState = readTrimmedString(rawRoot.initialState)
  const currentState = readTrimmedString(rawRoot.currentState) ?? undefined
  const categoryVisual = resolveCategoryVisual("Flow", "Task")
  const stateDesc = descriptorMap.get("Elsa.State")

  const stateExecMap = new Map<string, ActivityExecutionOverlay>()
  for (const state of states) {
    const exec = resolveStateExecution({ state, currentState, executionMap })
    if (exec) stateExecMap.set(state.name, exec)
  }
  const hasAnyExec = readOnly && stateExecMap.size > 0
  const designer = isPlainObject(rawRoot.metadata) && isPlainObject(rawRoot.metadata.designer) ? rawRoot.metadata.designer : null
  const layoutDirection = normalizeLayoutDirection(designer?.layoutDirection)
  const rawNodes: ElsaCanvasNode[] = states.map((state, idx) => {
    const outboundCount = outboundCounts.get(state.name) ?? 0
    const isInitial = initialState ? state.name === initialState : Boolean(state.isInitial || idx === 0)
    const execution = stateExecMap.get(state.name)
    return {
      id: state.name,
      type: "elsaState",
      position: readDesignerPos({ meta: state.metadata, rootDesigner: designer, stateName: state.name, idx }),
      data: {
        activity: { id: state.name, name: state.name, type: "Elsa.State", entry: state.entry ?? null, exit: state.exit ?? null, metadata: state.metadata },
        descriptor: stateDesc,
        label: state.name,
        subtitle: "Elsa.State",
        categoryVisual,
        hasTargetPort: true,
        outputPorts: [{ name: "Done", displayName: "Done" }],
        canStartWorkflow: isInitial,
        readOnly,
        execution,
        stateMeta: { isInitial, isFinal: outboundCount === 0, outboundCount, isDimmed: hasAnyExec && !execution },
      },
    }
  })

  const pairSeen = new Map<string, number>()
  const edges = validTransitions.map((tr, idx) => {
    const pairKey = `${tr.from}->${tr.to}`
    const pairIndex = pairSeen.get(pairKey) ?? 0
    pairSeen.set(pairKey, pairIndex + 1)
    return buildStateTransitionEdge({
      edgeId: `sm-edge:${idx}:${tr.name || pairKey}`,
      transition: tr,
      pairIndex,
      pairCount: pairCounts.get(pairKey) ?? 1,
      readOnly,
      executionMap,
      stateExecMap,
    })
  })

  const hasSavedPos = states.some(
    (s) => Boolean(toValidPosition(getDesignerPositionObj(s.metadata)) ?? getRootStatePosition(designer, s.name))
  )
  const needsAutoLayout = states.length > 1 && !hasSavedPos
  return { nodes: orientNodes(rawNodes, layoutDirection), edges, isEditableFlowchart: !readOnly, rootType: "Elsa.StateMachine", kind: "statemachine", layoutDirection, needsAutoLayout }
}
