import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type {
  ElsaActivityJson,
  ElsaCanvasNode,
  ElsaStateMachineState,
  ElsaStateMachineTransition,
  ElsaWorkflowKind,
} from "@/lib/workflows/workflow-types"

export function detectWorkflowKind(rootType?: string | null): ElsaWorkflowKind {
  if (rootType === "Elsa.Sequence") return "sequence"
  if (rootType === "Elsa.StateMachine") return "statemachine"
  return "flowchart"
}

export function workflowKindLabel(kind: ElsaWorkflowKind): string {
  if (kind === "sequence") return "Sequence"
  if (kind === "statemachine") return "State Machine"
  return "Flowchart"
}

export function makeUniqueId(base: string, existingIds: Set<string>): string {
  const clean = base.replace(/[^a-zA-Z0-9_]/g, "") || "Item"
  let index = 1
  while (existingIds.has(`${clean}${index}`)) {
    index += 1
  }
  return `${clean}${index}`
}

export function cloneActivityJson(
  source: ElsaActivityJson,
  existingIds: Set<string>,
  offset = { x: 40, y: 40 }
): ElsaActivityJson {
  const clone = structuredClone(source)
  const base = source.id.replace(/\d+$/, "") || source.type.split(".").pop() || "Step"
  const nextId = makeUniqueId(base, existingIds)
  clone.id = nextId
  delete clone.nodeId
  if (clone.name) {
    clone.name = `${clone.name} (Copy)`
  }
  const prevMeta = isPlainObject(clone.metadata) ? clone.metadata : {}
  const prevDesigner = isPlainObject(prevMeta.designer) ? prevMeta.designer : {}
  const prevPos = isPlainObject(prevDesigner.position) ? prevDesigner.position : { x: 120, y: 120 }
  clone.metadata = {
    ...prevMeta,
    designer: {
      ...prevDesigner,
      position: {
        x: Math.round(Number(prevPos.x ?? 120) + offset.x),
        y: Math.round(Number(prevPos.y ?? 120) + offset.y),
      },
    },
  }
  return clone
}

export function extractForkBranches(activity: ElsaActivityJson): string[] {
  const raw = activity.branches ?? activity.Branches
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean)
  }
  if (isPlainObject(raw) && isPlainObject(raw.expression) && Array.isArray(raw.expression.value)) {
    return raw.expression.value.map((item) => String(item).trim()).filter(Boolean)
  }
  return []
}

export function writeForkBranches(
  activity: ElsaActivityJson,
  branches: string[]
): ElsaActivityJson {
  const cleaned = branches.map((b) => b.trim()).filter(Boolean)
  return {
    ...activity,
    branches: cleaned,
  }
}

export function applySequencePositions(nodes: ElsaCanvasNode[]): ElsaCanvasNode[] {
  return nodes.map((node, idx) => ({
    ...node,
    position: {
      x: 240,
      y: 60 + idx * 148,
    },
  }))
}

export function moveArrayItem<T>(items: T[], index: number, direction: "up" | "down"): T[] {
  const target = direction === "up" ? index - 1 : index + 1
  if (target < 0 || target >= items.length) return items
  const next = [...items]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}

export function createStateActivity(
  existingIds: Set<string>,
  position = { x: 160, y: 140 }
): ElsaStateMachineState {
  const id = makeUniqueId("State", existingIds)
  return {
    id,
    name: id,
    type: "Elsa.State",
    version: 1,
    isInitial: existingIds.size === 0,
    isFinal: false,
    entry: null,
    exit: null,
    metadata: {
      designer: {
        position: { x: Math.round(position.x), y: Math.round(position.y) },
      },
    },
  }
}

export function createStateTransitionItem(options: {
  source: string
  target: string
  event?: string
  existingIds?: Set<string>
}): ElsaStateMachineTransition {
  const id = makeUniqueId("Trans", options.existingIds ?? new Set())
  return {
    id,
    source: options.source,
    target: options.target,
    event: options.event?.trim() || "OnEvent",
  }
}

export function extractStateMeta(activity: ElsaActivityJson): {
  isInitial: boolean
  isFinal: boolean
  entryName: string | null
  exitName: string | null
} {
  const isInitial = Boolean(activity.isInitial)
  const isFinal = Boolean(activity.isFinal)
  const entry = isPlainObject(activity.entry) ? activity.entry : null
  const exit = isPlainObject(activity.exit) ? activity.exit : null
  return {
    isInitial,
    isFinal,
    entryName: entry ? String(entry.name || entry.type || "Entry") : null,
    exitName: exit ? String(exit.name || exit.type || "Exit") : null,
  }
}
