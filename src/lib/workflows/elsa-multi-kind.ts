import i18n from "@/lib/i18n"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import { makeUniqueId, stripTrailingDigits } from "@/lib/workflows/elsa-state-machine-helpers"
import type {
  ElsaActivityJson,
  ElsaWorkflowKind,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export {
  buildSequenceChainEdges,
  layoutSequenceNodes,
  reorderSequenceNodesByPosition,
} from "@/lib/workflows/elsa-sequence-helpers"
export {
  createStateJson,
  createStateTransitionItem,
  createTransitionJson,
  extractStateMeta,
  formatTransitionLabel,
  makeUniqueId,
  stripTrailingDigits,
} from "@/lib/workflows/elsa-state-machine-helpers"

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
