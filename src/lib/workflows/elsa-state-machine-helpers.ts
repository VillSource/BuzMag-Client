import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type {
  ElsaActivityJson,
  ElsaStateMachineStateJson,
  ElsaStateMachineTransition,
  ElsaStateMachineTransitionJson,
} from "@/lib/workflows/workflow-types"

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
