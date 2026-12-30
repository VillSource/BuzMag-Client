import i18n from "@/lib/i18n"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

export interface SubflowSlotInfo {
  slotKey: string
  displayName: string
  childCount: number
  hasContent: boolean
  isSelfContainer: boolean
}

const CONTAINER_TYPES = new Set([
  "Elsa.Flowchart",
  "Elsa.Sequence",
  "Elsa.StateMachine",
  "Elsa.Container",
])

const KNOWN_SLOTS_BY_TYPE: Record<string, Array<{ key: string; labelKey: string }>> = {
  "Elsa.If": [
    { key: "then", labelKey: "workflowsUi.studio.slots.then" },
    { key: "else", labelKey: "workflowsUi.studio.slots.else" },
  ],
  "Elsa.ForEach": [{ key: "body", labelKey: "workflowsUi.studio.slots.body" }],
  "Elsa.ParallelForEach": [{ key: "body", labelKey: "workflowsUi.studio.slots.body" }],
  "Elsa.While": [{ key: "body", labelKey: "workflowsUi.studio.slots.body" }],
  "Elsa.For": [{ key: "body", labelKey: "workflowsUi.studio.slots.body" }],
  "Elsa.State": [
    { key: "entry", labelKey: "workflowsUi.studio.slots.entry" },
    { key: "exit", labelKey: "workflowsUi.studio.slots.exit" },
  ],
}

const FALLBACK_SLOT_KEYS = ["then", "else", "body", "entry", "exit", "catch"]

const countChildren = (value: unknown) => {
  if (!isPlainObject(value)) return 0
  return Array.isArray(value.activities) ? value.activities.length : 1
}

const toSlotKey = (name: string) => name.charAt(0).toLowerCase() + name.slice(1)

export const toDisplayLabel = (key: string) => key.charAt(0).toUpperCase() + key.slice(1)

function appendEmbeddedSlots(slotMap: Map<string, string>, descriptor?: ActivityDescriptor) {
  for (const port of descriptor?.ports ?? []) {
    const rawName = port.name?.trim()
    if (rawName && String(port.type ?? "").toLowerCase() === "embedded") {
      slotMap.set(toSlotKey(rawName), port.displayName || rawName)
    }
  }
}

function appendKnownAndFallbackSlots(slotMap: Map<string, string>, activity: ElsaActivityJson) {
  for (const item of KNOWN_SLOTS_BY_TYPE[activity.type] ?? []) {
    if (!slotMap.has(item.key)) slotMap.set(item.key, i18n.t(item.labelKey))
  }
  for (const key of FALLBACK_SLOT_KEYS) {
    if (isPlainObject(activity[key]) && !slotMap.has(key)) {
      slotMap.set(key, toDisplayLabel(key))
    }
  }
}

export function detectSubflowSlots(
  activity: ElsaActivityJson,
  descriptor?: ActivityDescriptor
): SubflowSlotInfo[] {
  if (CONTAINER_TYPES.has(activity.type)) {
    const count = Array.isArray(activity.activities) ? activity.activities.length : 0
    return [
      {
        slotKey: "__self__",
        displayName: i18n.t("workflowsUi.studio.slots.nestedSteps"),
        childCount: count,
        hasContent: count > 0,
        isSelfContainer: true,
      },
    ]
  }
  const slotMap = new Map<string, string>()
  appendEmbeddedSlots(slotMap, descriptor)
  appendKnownAndFallbackSlots(slotMap, activity)
  return Array.from(slotMap.entries()).map(([slotKey, displayName]) => ({
    slotKey,
    displayName,
    childCount: countChildren(activity[slotKey]),
    hasContent: isPlainObject(activity[slotKey]),
    isSelfContainer: false,
  }))
}
