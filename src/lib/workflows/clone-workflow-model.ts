import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"

export function cloneWorkflowModel(
  source: WorkflowDefinitionModel,
  input: { definitionId: string; name?: string | null; description?: string | null }
): WorkflowDefinitionModel {
  // Elsa qualifies nested node paths with the version or definition ID.
  // Keep local activity IDs intact so connections and expressions still resolve.
  const prefixes = [source.id, source.definitionId].filter(Boolean).map((id) => `${id}:`)
  const root = JSON.stringify(source.root ?? null, (key, value: unknown) => {
    if (key !== "nodeId" || typeof value !== "string") return value
    const prefix = prefixes.find((item) => value.startsWith(item))
    return prefix ? `${input.definitionId}:${value.slice(prefix.length)}` : value
  })
  return {
    definitionId: input.definitionId,
    name: input.name,
    description: input.description ?? null,
    version: 1,
    isLatest: true,
    isPublished: false,
    isReadonly: false,
    isSystem: false,
    root: JSON.parse(root),
    variables: source.variables,
    inputs: source.inputs,
    outputs: source.outputs,
    outcomes: source.outcomes,
    customProperties: source.customProperties,
    options: source.options,
    usableAsActivity: source.usableAsActivity,
    toolVersion: source.toolVersion,
  }
}

export function cloneIntoWorkflow(
  source: WorkflowDefinitionModel,
  target: WorkflowDefinitionModel
) {
  const { definitionId, name, description } = target
  if (!definitionId || !source.definitionId || definitionId === source.definitionId) return null
  if (target.isReadonly || target.isSystem || !target.id || !source.root) return null
  return {
    ...cloneWorkflowModel(source, { definitionId, name, description }),
    id: target.id,
    version: target.version,
    tenantId: target.tenantId,
    createdAt: target.createdAt,
  }
}
