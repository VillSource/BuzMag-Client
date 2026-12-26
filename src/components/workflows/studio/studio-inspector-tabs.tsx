import { StudioNodeInspector } from "@/components/workflows/studio/studio-node-inspector"
import { StudioStateInspector } from "@/components/workflows/studio/studio-state-inspector"
import { StudioTransitionInspector } from "@/components/workflows/studio/studio-transition-inspector"
import { StudioWorkflowIoTab } from "@/components/workflows/studio/studio-workflow-io-tab"
import {
  StudioWorkflowJsonTab,
  StudioWorkflowPropertiesTab,
  StudioWorkflowVersionsTab,
} from "@/components/workflows/studio/studio-workflow-settings-tabs"
import { StudioWorkflowVariablesTab } from "@/components/workflows/studio/studio-workflow-variables-tab"
import type { useWorkflowStudio } from "@/hooks/use-workflow-studio"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

type StudioState = ReturnType<typeof useWorkflowStudio>

function buildInspectorSlotProps(studio: StudioState, readOnly: boolean) {
  const { draftModel, catalog } = studio
  const defaultStorage =
    catalog.storageDriverOptions[0]?.value ??
    "Elsa.Workflows.Runtime.WorkflowInstanceStorageDriver"
  const onCreateVariable = (
    name: string,
    typeName: string,
    storageDriverTypeName?: string | null
  ): string | null => {
    const trimmed = name.trim()
    if (!trimmed || !draftModel) return null
    const existing = draftModel.variables ?? []
    const matched = existing.find((v) => v.name === trimmed)
    if (matched) return matched.id || matched.name || trimmed
    studio.updateWorkflowMeta({
      variables: [
        ...existing,
        {
          id: trimmed,
          name: trimmed,
          typeName: typeName || "Object",
          isArray: false,
          value: null,
          storageDriverTypeName: storageDriverTypeName || defaultStorage,
        },
      ],
    })
    return trimmed
  }
  return {
    descriptorMap: catalog.descriptorMap,
    categorizedDescriptors: catalog.categorizedDescriptors,
    expressionDescriptors: catalog.expressionDescriptors,
    storageDriverOptions: catalog.storageDriverOptions,
    definitionId: draftModel?.definitionId,
    variables: draftModel?.variables ?? [],
    workflowInputs: draftModel?.inputs ?? [],
    workflowOutputs: draftModel?.outputs ?? [],
    readOnly,
    onCreateVariable,
  }
}

export function StudioWorkflowLevelTabs({
  activeTab,
  studio,
  readOnly,
}: Readonly<{
  activeTab: StudioInspectorTab
  studio: StudioState
  readOnly: boolean
}>) {
  const { draftModel, catalog } = studio
  if (!draftModel) return null

  if (activeTab === "io") {
    return (
      <StudioWorkflowIoTab
        inputs={draftModel.inputs ?? []}
        outputs={draftModel.outputs ?? []}
        typeOptions={catalog.variableTypeOptions}
        readOnly={readOnly}
        onChangeInputs={(inputs) => studio.updateWorkflowMeta({ inputs })}
        onChangeOutputs={(outputs) => studio.updateWorkflowMeta({ outputs })}
      />
    )
  }
  if (activeTab === "variables") {
    return (
      <StudioWorkflowVariablesTab
        variables={draftModel.variables ?? []}
        typeOptions={catalog.variableTypeOptions}
        storageDriverOptions={catalog.storageDriverOptions}
        readOnly={readOnly}
        onChangeVariables={(variables) => studio.updateWorkflowMeta({ variables })}
      />
    )
  }
  if (activeTab === "versions") {
    return (
      <StudioWorkflowVersionsTab
        versions={studio.versions}
        currentVersion={draftModel.version}
        isReverting={studio.mutations.isReverting}
        readOnly={Boolean(draftModel.isReadonly)}
        onRevert={(version) => {
          if (draftModel.definitionId) {
            void studio.mutations.revertToVersion({
              definitionId: draftModel.definitionId,
              version,
            })
          }
        }}
      />
    )
  }
  if (activeTab === "json") {
    return (
      <StudioWorkflowJsonTab
        buildSerializedModel={studio.buildSerializedModel}
        readOnly={Boolean(draftModel.isReadonly)}
        onApplyJson={studio.applyRawJsonToCanvas}
      />
    )
  }
  return (
    <StudioWorkflowPropertiesTab
      model={draftModel}
      activationStrategies={catalog.activationStrategies}
      incidentStrategies={catalog.incidentStrategies}
      readOnly={readOnly}
      onUpdateMeta={studio.updateWorkflowMeta}
    />
  )
}

export function StudioSelectionInspector({
  studio,
  readOnly,
}: Readonly<{
  studio: StudioState
  readOnly: boolean
}>) {
  const { draftModel, selectedNode, selectedEdge, activeKind } = studio
  if (!draftModel) return null
  const shared = buildInspectorSlotProps(studio, readOnly)

  if (selectedEdge && activeKind === "statemachine") {
    return (
      <StudioTransitionInspector
        {...shared}
        edge={selectedEdge}
        states={studio.nodes}
        onUpdateTransition={studio.sm.updateTransitionEdge}
        onDeleteTransition={(edgeId) => {
          studio.setEdges((prev) => prev.filter((e) => e.id !== edgeId))
          studio.setSelectedEdgeId(null)
          studio.history.markDirty()
        }}
        onOpenSubflow={studio.openSubflow}
      />
    )
  }
  if (!selectedNode) return null
  if (activeKind === "statemachine") {
    return (
      <StudioStateInspector
        {...shared}
        node={selectedNode}
        allStates={studio.nodes}
        outboundEdges={studio.edges.filter((e) => e.source === selectedNode.id)}
        onRenameState={studio.sm.renameStateNode}
        onSetInitial={studio.sm.setInitialState}
        onUpdateActivity={(updater) => studio.updateNodeActivity(selectedNode.id, updater)}
        onAddTransition={studio.sm.addTransitionBetween}
        onSelectTransition={(edgeId) => {
          studio.setSelectedNodeId(null)
          studio.setSelectedEdgeId(edgeId)
          studio.setInspectorTab("node")
        }}
        onReorderTransition={studio.sm.reorderOutboundTransition}
        onOpenSubflow={studio.openSubflow}
        onCloneState={() => studio.sm.cloneStateNode(selectedNode.id)}
        onDeleteState={() => studio.deleteSelectedNode(selectedNode.id)}
      />
    )
  }
  return (
    <StudioNodeInspector
      node={selectedNode}
      expressionDescriptors={shared.expressionDescriptors}
      definitionId={shared.definitionId}
      variables={shared.variables}
      workflowInputs={shared.workflowInputs}
      workflowOutputs={shared.workflowOutputs}
      readOnly={readOnly}
      onUpdateActivity={(updater) => studio.updateNodeActivity(selectedNode.id, updater)}
      onOpenSubflow={studio.openSubflow}
      onCloneNode={() => studio.cloneSelectedNode(selectedNode.id)}
      onDeleteNode={() => studio.deleteSelectedNode(selectedNode.id)}
    />
  )
}
