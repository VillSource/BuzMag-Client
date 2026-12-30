import i18n from "@/lib/i18n"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type {
  ElsaActivityJson,
  ElsaStateMachineStateJson,
  ElsaStateMachineTransition,
  ElsaStateMachineTransitionJson,
  ElsaWorkflowKind,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export {
  buildSequenceChainEdges,
  layoutSequenceNodes,
  reorderSequenceNodesByPosition,
} from "@/lib/workflows/elsa-sequence-helpers"

export interface WorkflowKindOption {
  kind: ElsaWorkflowKind
  rootType: "Elsa.Flowchart" | "Elsa.Sequence" | "Elsa.StateMachine"
  label: string
  shortLabel: string
  description: string
  defaultLayoutDirection: WorkflowLayoutDirection
}

export const WORKFLOW_KIND_OPTIONS: WorkflowKindOption[] = [
  {
    kind: "flowchart",
    rootType: "Elsa.Flowchart",
    get label() {
      return i18n.t("workflowsUi.shared.kinds.flowchart.label")
    },
    get shortLabel() {
      return i18n.t("workflowsUi.shared.kinds.flowchart.shortLabel")
    },
    get description() {
      return i18n.t("workflowsUi.shared.kinds.flowchart.description")
    },
    defaultLayoutDirection: "LR",
  },
  {
    kind: "sequence",
    rootType: "Elsa.Sequence",
    get label() {
      return i18n.t("workflowsUi.shared.kinds.sequence.label")
    },
    get shortLabel() {
      return i18n.t("workflowsUi.shared.kinds.sequence.shortLabel")
    },
    get description() {
      return i18n.t("workflowsUi.shared.kinds.sequence.description")
    },
    defaultLayoutDirection: "TB",
  },
  {
    kind: "statemachine",
    rootType: "Elsa.StateMachine",
    get label() {
      return i18n.t("workflowsUi.shared.kinds.stateMachine.label")
    },
    get shortLabel() {
      return i18n.t("workflowsUi.shared.kinds.stateMachine.shortLabel")
    },
    get description() {
      return i18n.t("workflowsUi.shared.kinds.stateMachine.description")
    },
    defaultLayoutDirection: "LR",
  },
]

export function detectWorkflowKind(rootType?: string | null): ElsaWorkflowKind {
  if (rootType === "Elsa.Sequence") return "sequence"
  if (rootType === "Elsa.StateMachine") return "statemachine"
  return "flowchart"
}

export function rootTypeForKind(
  kind: ElsaWorkflowKind
): "Elsa.Flowchart" | "Elsa.Sequence" | "Elsa.StateMachine" {
  if (kind === "sequence") return "Elsa.Sequence"
  if (kind === "statemachine") return "Elsa.StateMachine"
  return "Elsa.Flowchart"
}

export function workflowKindLabel(kind: ElsaWorkflowKind): string {
  if (kind === "sequence") return i18n.t("workflowsUi.shared.kinds.sequence.label")
  if (kind === "statemachine") return i18n.t("workflowsUi.shared.kinds.stateMachine.label")
  return i18n.t("workflowsUi.shared.kinds.flowchart.label")
}

export function createRootContainerByKind(
  kind: ElsaWorkflowKind,
  idPrefix?: string
): Record<string, unknown> {
  if (kind === "sequence") {
    return {
      id: idPrefix ?? "Sequence1",
      type: "Elsa.Sequence",
      version: 1,
      activities: [],
      metadata: { designer: { layoutDirection: "TB" } },
    }
  }
  if (kind === "statemachine") {
    return {
      id: idPrefix ?? "StateMachine1",
      type: "Elsa.StateMachine",
      version: 1,
      initialState: "Initial",
      states: [{ name: "Initial", metadata: { designer: { position: { x: 120, y: 160 } } } }],
      transitions: [],
      metadata: { designer: { layoutDirection: "LR" } },
    }
  }
  return {
    id: idPrefix ?? "Flowchart1",
    type: "Elsa.Flowchart",
    version: 1,
    activities: [],
    connections: [],
    metadata: { designer: { layoutDirection: "LR" } },
  }
}

const DEFAULT_CLONE_OFFSET = { x: 40, y: 40 }
const DEFAULT_STATE_POSITION = { x: 160, y: 140 }

export function stripTrailingDigits(value: string): string {
  let end = value.length
  while (end > 0 && value[end - 1] >= "0" && value[end - 1] <= "9") {
    end -= 1
  }
  return value.slice(0, end)
}

export function makeUniqueId(base: string, existingIds: Set<string>): string {
  const clean = base.replace(/\W/g, "") || "Item"
  let index = 1
  while (existingIds.has(`${clean}${index}`)) index += 1
  return `${clean}${index}`
}

export function cloneActivityJson(
  source: ElsaActivityJson,
  existingIds: Set<string>,
  offset = DEFAULT_CLONE_OFFSET
): ElsaActivityJson {
  const clone = structuredClone(source)
  const base = stripTrailingDigits(source.id) || source.type.split(".").pop() || "Step"
  clone.id = makeUniqueId(base, existingIds)
  delete clone.nodeId
  if (clone.name) clone.name = i18n.t("workflowsUi.studio.state.copySuffix", { name: clone.name })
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
  if (Array.isArray(raw)) return raw.map((item) => String(item).trim()).filter(Boolean)
  if (isPlainObject(raw) && isPlainObject(raw.expression) && Array.isArray(raw.expression.value)) {
    return raw.expression.value.map((item) => String(item).trim()).filter(Boolean)
  }
  return []
}

export function writeForkBranches(
  activity: ElsaActivityJson,
  branches: string[]
): ElsaActivityJson {
  return { ...activity, branches: branches.map((b) => b.trim()).filter(Boolean) }
}

export function moveArrayItem<T>(items: T[], index: number, direction: "up" | "down"): T[] {
  const target = direction === "up" ? index - 1 : index + 1
  if (target < 0 || target >= items.length) return items
  const next = [...items]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}

export function createStateJson(
  existingNames: Set<string>,
  position = DEFAULT_STATE_POSITION
): ElsaStateMachineStateJson {
  return {
    name: makeUniqueId("State", existingNames),
    entry: null,
    exit: null,
    metadata: { designer: { position: { x: Math.round(position.x), y: Math.round(position.y) } } },
  }
}

export function createTransitionJson(options: {
  from: string
  to: string
  existingNames: Set<string>
}): ElsaStateMachineTransitionJson {
  return {
    name: makeUniqueId("Transition", options.existingNames),
    displayName: null,
    from: options.from,
    to: options.to,
    trigger: null,
    condition: null,
    action: null,
  }
}

export function formatTransitionLabel(transition: ElsaStateMachineTransitionJson): string {
  const label = transition.displayName?.trim() || transition.name?.trim()
  if (label) return label
  const triggerLabel = transition.trigger?.name?.trim()
  if (triggerLabel) return triggerLabel
  return transition.trigger ? "Triggered" : "Auto"
}

export function ensureUniqueActivityTreeIds(
  activity: ElsaActivityJson,
  usedIds: Set<string>
): ElsaActivityJson {
  const clone = structuredClone(activity)
  const rawId = typeof clone.id === "string" && clone.id.trim() ? clone.id.trim() : ""
  if (!rawId || usedIds.has(rawId)) {
    const base = stripTrailingDigits(rawId || clone.type.split(".").pop() || "Act")
    clone.id = makeUniqueId(base, usedIds)
  }
  usedIds.add(clone.id)
  if (Array.isArray(clone.activities)) {
    clone.activities = clone.activities.map((child) =>
      isPlainObject(child) ? ensureUniqueActivityTreeIds(child as ElsaActivityJson, usedIds) : child
    )
  }
  return clone
}

export function createStateTransitionItem(options: {
  source: string
  target: string
  event?: string
  existingIds?: Set<string>
}): ElsaStateMachineTransition {
  return {
    id: makeUniqueId("Trans", options.existingIds ?? new Set()),
    source: options.source,
    target: options.target,
    event: options.event?.trim() || "OnEvent",
  }
}

function resolveSlotName(slot: unknown, fallback: string): string | null {
  if (!isPlainObject(slot)) return null
  const val = slot.name || slot.type
  return typeof val === "string" ? val : fallback
}

export function extractStateMeta(activity: ElsaActivityJson) {
  return {
    isInitial: Boolean(activity.isInitial),
    isFinal: Boolean(activity.isFinal),
    entryName: resolveSlotName(activity.entry, "Entry"),
    exitName: resolveSlotName(activity.exit, "Exit"),
  }
}
