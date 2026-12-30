import type { Viewport } from "@xyflow/react"
import i18n from "@/lib/i18n"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import { serializeFlowToDefinition } from "@/lib/workflows/elsa-flowchart-serializer"
import { readStateMachineSlot, writeStateMachineSlot } from "@/lib/workflows/elsa-subworkflow-sm"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export { switchContainerKind } from "@/lib/workflows/elsa-subworkflow-sm"

export interface SubflowPathSegment {
  nodeId: string
  slotKey: string
  label: string
  ownerKind?: "activity" | "state" | "transition"
  preferredContainerType?: "Elsa.Flowchart" | "Elsa.Sequence"
}

export function buildSubflowCanvasKey(rootKey: string, path: SubflowPathSegment[]): string {
  if (path.length === 0) return `${rootKey}::__root__`
  const pathKey = path.map((s) => `${s.nodeId}:${s.slotKey}`).join("/")
  return `${rootKey}::${pathKey}`
}

export function toPreferredContainerType(
  kind?: "flowchart" | "sequence"
): "Elsa.Flowchart" | "Elsa.Sequence" | undefined {
  if (kind === "flowchart") return "Elsa.Flowchart"
  if (kind === "sequence") return "Elsa.Sequence"
  return undefined
}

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
const toDisplayLabel = (key: string) => key.charAt(0).toUpperCase() + key.slice(1)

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

export function createEmptyContainerForSlot(
  parentNodeId: string,
  slotKey: string,
  preferredType: "Elsa.Flowchart" | "Elsa.Sequence" = "Elsa.Sequence"
): Record<string, unknown> {
  const safeSuffix = slotKey === "__self__" ? "Inner" : toDisplayLabel(slotKey)
  if (preferredType === "Elsa.Sequence") {
    return {
      id: `${parentNodeId}_${safeSuffix}_Seq`,
      type: "Elsa.Sequence",
      version: 1,
      activities: [],
      metadata: { designer: { layoutDirection: "TB" } },
    }
  }
  return {
    id: `${parentNodeId}_${safeSuffix}_Flow`,
    type: "Elsa.Flowchart",
    version: 1,
    activities: [],
    connections: [],
    metadata: { designer: { layoutDirection: "LR" } },
  }
}

export function ensureEditableContainer(
  rawSlot: unknown,
  parentNodeId: string,
  slotKey: string,
  preferredType: "Elsa.Flowchart" | "Elsa.Sequence" = "Elsa.Sequence"
): Record<string, unknown> {
  if (!isPlainObject(rawSlot)) {
    return createEmptyContainerForSlot(parentNodeId, slotKey, preferredType)
  }
  const type = typeof rawSlot.type === "string" ? rawSlot.type : ""
  if (type === "Elsa.Flowchart" || type === "Elsa.Sequence" || type === "Elsa.StateMachine") {
    return rawSlot
  }
  const wrappedId = typeof rawSlot.id === "string" ? rawSlot.id : `${parentNodeId}_Step1`
  return {
    ...createEmptyContainerForSlot(parentNodeId, slotKey, preferredType),
    activities: [{ ...rawSlot, id: wrappedId }],
  }
}

function findActivityIndex(container: Record<string, unknown>, nodeId: string): number {
  const list = Array.isArray(container.activities) ? container.activities : []
  return list.findIndex((item) => isPlainObject(item) && item.id === nodeId)
}

export function readContainerAtPath(
  root: unknown,
  path: SubflowPathSegment[]
): Record<string, unknown> | null {
  if (!isPlainObject(root)) return null
  let current: Record<string, unknown> = root
  for (const segment of path) {
    if (current.type === "Elsa.StateMachine") {
      current = ensureEditableContainer(
        readStateMachineSlot(current, segment),
        segment.nodeId,
        segment.slotKey,
        segment.preferredContainerType
      )
      continue
    }
    const idx = findActivityIndex(current, segment.nodeId)
    if (idx < 0) return null
    const target = (current.activities as Record<string, unknown>[])[idx]
    const raw = segment.slotKey === "__self__" ? target : target[segment.slotKey]
    current = ensureEditableContainer(
      raw,
      segment.nodeId,
      segment.slotKey,
      segment.preferredContainerType
    )
  }
  return current
}

function writeNestedAtIndex(
  container: Record<string, unknown>,
  path: SubflowPathSegment[],
  depth: number,
  nextValue: Record<string, unknown>
): Record<string, unknown> {
  const seg = path[depth]
  const isLeaf = depth === path.length - 1
  if (container.type === "Elsa.StateMachine") {
    const slotVal = readStateMachineSlot(container, seg)
    const updated = isLeaf
      ? nextValue
      : writeNestedAtIndex(
          ensureEditableContainer(slotVal, seg.nodeId, seg.slotKey, seg.preferredContainerType),
          path,
          depth + 1,
          nextValue
        )
    return writeStateMachineSlot(container, seg, updated)
  }
  const list = Array.isArray(container.activities) ? [...container.activities] : []
  const idx = findActivityIndex(container, seg.nodeId)
  if (idx < 0) return container
  const target = { ...(list[idx] as Record<string, unknown>) }
  if (seg.slotKey === "__self__") {
    list[idx] = isLeaf
      ? { ...target, ...nextValue, id: target.id }
      : writeNestedAtIndex(
          ensureEditableContainer(target, seg.nodeId, seg.slotKey, seg.preferredContainerType),
          path,
          depth + 1,
          nextValue
        )
  } else {
    target[seg.slotKey] = isLeaf
      ? nextValue
      : writeNestedAtIndex(
          ensureEditableContainer(
            target[seg.slotKey],
            seg.nodeId,
            seg.slotKey,
            seg.preferredContainerType
          ),
          path,
          depth + 1,
          nextValue
        )
    list[idx] = target
  }
  return { ...container, activities: list }
}

export function writeContainerAtPath(
  root: unknown,
  path: SubflowPathSegment[],
  nextContainer: Record<string, unknown>
): Record<string, unknown> {
  if (path.length === 0) return nextContainer
  const safeRoot = isPlainObject(root)
    ? root
    : { id: "Flowchart1", type: "Elsa.Flowchart", version: 1, activities: [], connections: [] }
  return writeNestedAtIndex(safeRoot, path, 0, nextContainer)
}

export function buildSerializedModelWithPath(options: {
  definition: LinkedWorkflowDefinitionModel
  path: SubflowPathSegment[]
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  viewport?: Viewport
  layoutDirection?: WorkflowLayoutDirection
}): WorkflowDefinitionModel {
  const { definition, path, nodes, edges, viewport, layoutDirection } = options
  if (path.length === 0)
    return serializeFlowToDefinition({ definition, nodes, edges, viewport, layoutDirection })
  const subRoot =
    readContainerAtPath(definition.root, path) ?? createEmptyContainerForSlot("Sub", "Inner")
  const serializedSub = serializeFlowToDefinition({
    definition: { ...definition, root: subRoot as LinkedWorkflowDefinitionModel["root"] },
    nodes,
    edges,
    viewport,
    layoutDirection,
  })
  const nextRoot = writeContainerAtPath(
    definition.root,
    path,
    serializedSub.root as unknown as Record<string, unknown>
  )
  return { ...serializedSub, root: nextRoot as WorkflowDefinitionModel["root"] }
}
