import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { createRootContainerByKind } from "@/lib/workflows/elsa-multi-kind"
import {
  resolveActivityPorts,
  resolveCategoryVisual,
} from "@/lib/workflows/elsa-port-resolver"
import type {
  ActivityExecutionOverlay,
  ElsaActivityJson,
  ElsaCanvasNode,
  ElsaCanvasNodeType,
  ElsaConnectionJson,
  ElsaWorkflowKind,
} from "@/lib/workflows/workflow-types"

export function isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function shortActivityTypeName(typeName: string): string {
  const parts = typeName.split(".")
  return parts.at(-1) || typeName
}

export function resolveDesignerPosition(
  activity: ElsaActivityJson
): { x: number; y: number } | null {
  const pos = activity.metadata?.designer?.position
  if (
    typeof pos?.x === "number" &&
    typeof pos?.y === "number" &&
    Number.isFinite(pos.x) &&
    Number.isFinite(pos.y)
  ) {
    return { x: pos.x, y: pos.y }
  }
  return null
}

function resolveNodeExecution(
  activity: ElsaActivityJson,
  executionMap?: Map<string, ActivityExecutionOverlay>
): ActivityExecutionOverlay | undefined {
  if (!executionMap) {
    return undefined
  }
  const direct = executionMap.get(activity.id)
  if (direct) {
    return direct
  }
  return activity.nodeId ? executionMap.get(activity.nodeId) : undefined
}

function resolveNodeDisplayLabel(
  activity: ElsaActivityJson,
  descriptor: ActivityDescriptor | undefined,
  shortName: string
): string {
  const custom = activity.name?.trim()
  if (custom) {
    return custom
  }
  return descriptor?.displayName || shortName
}

function readCanStartFlag(activity: ElsaActivityJson): boolean {
  return (
    isPlainObject(activity.customProperties) &&
    activity.customProperties.canStartWorkflow === true
  )
}

export function buildCanvasNode(options: {
  activity: ElsaActivityJson
  descriptorMap: Map<string, ActivityDescriptor>
  executionMap?: Map<string, ActivityExecutionOverlay>
  readOnly: boolean
  fallbackPosition?: { x: number; y: number }
  nodeType?: ElsaCanvasNodeType
}): ElsaCanvasNode {
  const {
    activity,
    descriptorMap,
    executionMap,
    readOnly,
    fallbackPosition,
    nodeType = "elsaActivity",
  } = options
  const descriptor = descriptorMap.get(activity.type)
  const ports = resolveActivityPorts(activity, descriptor)
  const categoryVisual = resolveCategoryVisual(
    descriptor?.category,
    descriptor?.kind
  )
  const shortName = shortActivityTypeName(activity.type)
  const position = resolveDesignerPosition(activity) ??
    fallbackPosition ?? { x: 120, y: 120 }

  return {
    id: activity.id,
    type: nodeType,
    position,
    data: {
      activity,
      descriptor,
      label: resolveNodeDisplayLabel(activity, descriptor, shortName),
      subtitle: descriptor?.displayName || shortName,
      categoryVisual,
      hasTargetPort: ports.hasTargetPort,
      outputPorts: ports.outputPorts,
      canStartWorkflow: readCanStartFlag(activity),
      readOnly,
      execution: resolveNodeExecution(activity, executionMap),
    },
  }
}

function appendProjectedBranches(
  rawNode: Record<string, unknown>,
  parentId: string,
  accNodes: ElsaActivityJson[],
  accConns: ElsaConnectionJson[]
) {
  for (const branchKey of ["then", "else", "body"] as const) {
    const branch = rawNode[branchKey]
    if (!isPlainObject(branch)) {
      continue
    }
    const branchId = collectProjectedTree(branch, accNodes, accConns)
    if (branchId) {
      const port = branchKey.charAt(0).toUpperCase() + branchKey.slice(1)
      accConns.push({
        source: { activity: parentId, port },
        target: { activity: branchId, port: "In" },
      })
    }
  }
}

function resolveProjectedNodeId(rawId: unknown, nextIndex: number): string {
  if (typeof rawId === "string" || typeof rawId === "number") {
    return String(rawId)
  }
  return `Node_${nextIndex}`
}

export function collectProjectedTree(
  rawNode: Record<string, unknown>,
  accNodes: ElsaActivityJson[],
  accConns: ElsaConnectionJson[]
): string | null {
  const id = resolveProjectedNodeId(rawNode.id, accNodes.length + 1)
  const type =
    typeof rawNode.type === "string" ? rawNode.type : "Elsa.Activity"

  if (type === "Elsa.Sequence" && Array.isArray(rawNode.activities)) {
    let prevId: string | null = null
    for (const child of rawNode.activities) {
      if (!isPlainObject(child)) continue
      const childId = collectProjectedTree(child, accNodes, accConns)
      if (prevId && childId) {
        accConns.push({
          source: { activity: prevId, port: "Done" },
          target: { activity: childId, port: "In" },
        })
      }
      if (childId) prevId = childId
    }
    return prevId
  }

  accNodes.push({ ...(rawNode as ElsaActivityJson), id, type })
  appendProjectedBranches(rawNode, id, accNodes, accConns)
  return id
}

export function instantiateActivityNode(options: {
  descriptor: ActivityDescriptor
  position: { x: number; y: number }
  existingIds: Set<string>
  descriptorMap: Map<string, ActivityDescriptor>
}): ElsaCanvasNode {
  const { descriptor, position, existingIds, descriptorMap } = options
  const typeName = descriptor.typeName || "Elsa.WriteLine"
  const baseShort =
    shortActivityTypeName(typeName).replace(/[^a-zA-Z0-9]/g, "") || "Step"
  let index = 1
  while (existingIds.has(`${baseShort}${index}`)) {
    index += 1
  }
  const id = `${baseShort}${index}`

  const activity: ElsaActivityJson = {
    id,
    type: typeName,
    version: Number(descriptor.version) || 1,
    name: descriptor.displayName || baseShort,
    customProperties: {
      ...(isPlainObject(descriptor.customProperties)
        ? descriptor.customProperties
        : {}),
      canStartWorkflow:
        descriptor.kind === "Trigger" && descriptor.isStart === true,
    },
    metadata: {
      designer: {
        position: { x: Math.round(position.x), y: Math.round(position.y) },
      },
    },
  }

  return buildCanvasNode({
    activity,
    descriptorMap,
    readOnly: false,
    fallbackPosition: position,
  })
}

export function createBlankWorkflowModel(input: {
  definitionId?: string
  name: string
  description?: string
  kind?: ElsaWorkflowKind
}): WorkflowDefinitionModel {
  return {
    definitionId: input.definitionId?.trim() || undefined,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    version: 1,
    isLatest: true,
    isPublished: false,
    variables: [],
    inputs: [],
    outputs: [],
    outcomes: [],
    options: {
      usableAsActivity: false,
      autoUpdateConsumingWorkflows: true,
    },
    root: createRootContainerByKind(
      input.kind ?? "flowchart"
    ) as WorkflowDefinitionModel["root"],
  }
}
