import type { Viewport } from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import { serializeFlowToDefinition } from "@/lib/workflows/elsa-flowchart-serializer"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export interface SubflowPathSegment {
  nodeId: string
  slotKey: string
  label: string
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

const KNOWN_SLOTS_BY_TYPE: Record<string, Array<{ key: string; label: string }>> = {
  "Elsa.If": [
    { key: "then", label: "Then" },
    { key: "else", label: "Else" },
  ],
  "Elsa.ForEach": [{ key: "body", label: "Body" }],
  "Elsa.ParallelForEach": [{ key: "body", label: "Body" }],
  "Elsa.While": [{ key: "body", label: "Body" }],
  "Elsa.For": [{ key: "body", label: "Body" }],
  "Elsa.State": [
    { key: "entry", label: "Entry" },
    { key: "exit", label: "Exit" },
  ],
}

const FALLBACK_SLOT_KEYS = ["then", "else", "body", "entry", "exit", "catch"]

function countSlotChildren(value: unknown): number {
  if (!isPlainObject(value)) return 0
  if (Array.isArray(value.activities)) return value.activities.length
  return 1
}

function toSlotKey(name: string): string {
  return name.charAt(0).toLowerCase() + name.slice(1)
}

function toDisplayLabel(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1)
}

function collectDescriptorEmbeddedSlots(
  descriptor?: ActivityDescriptor
): Array<{ key: string; label: string }> {
  const ports = descriptor?.ports ?? []
  const result: Array<{ key: string; label: string }> = []
  for (const port of ports) {
    const portType = String(port.type ?? "").toLowerCase()
    const rawName = port.name?.trim()
    if (!rawName || portType !== "embedded") continue
    result.push({
      key: toSlotKey(rawName),
      label: port.displayName || rawName,
    })
  }
  return result
}

export function detectSubflowSlots(
  activity: ElsaActivityJson,
  descriptor?: ActivityDescriptor
): SubflowSlotInfo[] {
  if (CONTAINER_TYPES.has(activity.type)) {
    const count = Array.isArray(activity.activities)
      ? activity.activities.length
      : 0
    return [
      {
        slotKey: "__self__",
        displayName: "Nested Steps",
        childCount: count,
        hasContent: count > 0,
        isSelfContainer: true,
      },
    ]
  }

  const slotMap = new Map<string, string>()
  for (const item of collectDescriptorEmbeddedSlots(descriptor)) {
    slotMap.set(item.key, item.label)
  }
  for (const item of KNOWN_SLOTS_BY_TYPE[activity.type] ?? []) {
    if (!slotMap.has(item.key)) slotMap.set(item.key, item.label)
  }
  for (const key of FALLBACK_SLOT_KEYS) {
    if (isPlainObject(activity[key]) && !slotMap.has(key)) {
      slotMap.set(key, toDisplayLabel(key))
    }
  }

  return Array.from(slotMap.entries()).map(([slotKey, displayName]) => {
    const rawVal = activity[slotKey]
    const childCount = countSlotChildren(rawVal)
    return {
      slotKey,
      displayName,
      childCount,
      hasContent: isPlainObject(rawVal),
      isSelfContainer: false,
    }
  })
}

export function createEmptyContainerForSlot(
  parentNodeId: string,
  slotKey: string
): Record<string, unknown> {
  const safeSuffix = slotKey === "__self__" ? "Inner" : toDisplayLabel(slotKey)
  return {
    id: `${parentNodeId}_${safeSuffix}_Flow`,
    type: "Elsa.Flowchart",
    version: 1,
    activities: [],
    connections: [],
  }
}

export function ensureEditableContainer(
  rawSlot: unknown,
  parentNodeId: string,
  slotKey: string
): Record<string, unknown> {
  if (!isPlainObject(rawSlot)) {
    return createEmptyContainerForSlot(parentNodeId, slotKey)
  }
  const type = String(rawSlot.type ?? "")
  if (type === "Elsa.Flowchart" || type === "Elsa.Sequence" || type === "Elsa.StateMachine") {
    return rawSlot
  }
  const wrappedId = typeof rawSlot.id === "string" ? rawSlot.id : `${parentNodeId}_Step1`
  return {
    ...createEmptyContainerForSlot(parentNodeId, slotKey),
    activities: [{ ...rawSlot, id: wrappedId }],
    connections: [],
  }
}

function findActivityIndex(
  container: Record<string, unknown>,
  nodeId: string
): number {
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
    const idx = findActivityIndex(current, segment.nodeId)
    if (idx < 0) return null
    const list = current.activities as Record<string, unknown>[]
    const target = list[idx]
    if (segment.slotKey === "__self__") {
      current = ensureEditableContainer(target, segment.nodeId, segment.slotKey)
      continue
    }
    const nextSlot = target[segment.slotKey]
    current = ensureEditableContainer(nextSlot, segment.nodeId, segment.slotKey)
  }
  return current
}

function writeNestedAtIndex(
  container: Record<string, unknown>,
  path: SubflowPathSegment[],
  depth: number,
  nextValue: Record<string, unknown>
): Record<string, unknown> {
  const segment = path[depth]
  const rawList = Array.isArray(container.activities) ? container.activities : []
  const idx = findActivityIndex(container, segment.nodeId)
  if (idx < 0) return container

  const list = [...rawList]
  const target = { ...(list[idx] as Record<string, unknown>) }
  const isLeaf = depth === path.length - 1

  if (segment.slotKey === "__self__") {
    list[idx] = isLeaf
      ? { ...target, ...nextValue, id: target.id }
      : writeNestedAtIndex(
          ensureEditableContainer(target, segment.nodeId, segment.slotKey),
          path,
          depth + 1,
          nextValue
        )
    return { ...container, activities: list }
  }

  target[segment.slotKey] = isLeaf
    ? nextValue
    : writeNestedAtIndex(
        ensureEditableContainer(target[segment.slotKey], segment.nodeId, segment.slotKey),
        path,
        depth + 1,
        nextValue
      )
  list[idx] = target
  return { ...container, activities: list }
}

export function writeContainerAtPath(
  root: unknown,
  path: SubflowPathSegment[],
  nextContainer: Record<string, unknown>
): Record<string, unknown> {
  if (path.length === 0) return nextContainer
  const safeRoot = isPlainObject(root) ? root : { id: "Flowchart1", type: "Elsa.Flowchart", version: 1, activities: [], connections: [] }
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
  if (path.length === 0) {
    return serializeFlowToDefinition({ definition, nodes, edges, viewport, layoutDirection })
  }
  const subRoot = readContainerAtPath(definition.root, path) ?? createEmptyContainerForSlot("Sub", "Inner")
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
