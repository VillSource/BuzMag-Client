import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StudioNodeInspector } from "@/components/workflows/studio/studio-node-inspector"
import { StudioToolboxPanel } from "@/components/workflows/studio/studio-toolbox-panel"
import {
  StudioWorkflowJsonTab,
  StudioWorkflowPropertiesTab,
  StudioWorkflowVersionsTab,
} from "@/components/workflows/studio/studio-workflow-settings-tabs"
import { StudioWorkflowIoTab } from "@/components/workflows/studio/studio-workflow-io-tab"
import { StudioWorkflowVariablesTab } from "@/components/workflows/studio/studio-workflow-variables-tab"
import type { useWorkflowStudio } from "@/hooks/use-workflow-studio"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

type StudioState = ReturnType<typeof useWorkflowStudio>

function StudioWorkflowLevelTabs({
  activeTab,
  studio,
  readOnly,
}: {
  activeTab: StudioInspectorTab
  studio: StudioState
  readOnly: boolean
}) {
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
        readOnly={readOnly}
        onChangeVariables={(vars) =>
          studio.updateWorkflowMeta({ variables: vars })
        }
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
          if (!draftModel.definitionId) return
          void studio.mutations.revertToVersion({
            definitionId: draftModel.definitionId,
            version,
          })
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

export function StudioInspectorBody({ studio }: { studio: StudioState }) {
  const { draftModel, selectedNode, inspectorTab, setInspectorTab, catalog } =
    studio
  if (!draftModel) return null

  const readOnly = Boolean(!studio.isEditableFlowchart || draftModel.isReadonly)
  const activeTab: StudioInspectorTab =
    inspectorTab === "node" && !selectedNode ? "properties" : inspectorTab

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="border-b px-3 py-2">
        <Tabs
          value={activeTab}
          onValueChange={(val) => setInspectorTab(val as StudioInspectorTab)}
        >
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger
              value="node"
              disabled={!selectedNode}
              className="px-1 text-[11px]"
            >
              Step
            </TabsTrigger>
            <TabsTrigger value="properties" className="px-1 text-[11px]">
              Settings
            </TabsTrigger>
            <TabsTrigger value="io" className="px-1 text-[11px]">
              I/O
            </TabsTrigger>
            <TabsTrigger value="variables" className="px-1 text-[11px]">
              Vars
            </TabsTrigger>
            <TabsTrigger value="versions" className="px-1 text-[11px]">
              History
            </TabsTrigger>
            <TabsTrigger value="json" className="px-1 text-[11px]">
              JSON
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {activeTab === "node" && selectedNode ? (
        <StudioNodeInspector
          node={selectedNode}
          expressionDescriptors={catalog.expressionDescriptors}
          definitionId={draftModel.definitionId}
          variables={draftModel.variables ?? []}
          workflowInputs={draftModel.inputs ?? []}
          workflowOutputs={draftModel.outputs ?? []}
          readOnly={readOnly}
          onUpdateActivity={(updater) =>
            studio.updateNodeActivity(selectedNode.id, updater)
          }
          onOpenSubflow={studio.openSubflow}
          onCloneNode={() => studio.cloneSelectedNode(selectedNode.id)}
          onDeleteNode={() => studio.deleteSelectedNode(selectedNode.id)}
        />
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
          <StudioWorkflowLevelTabs
            activeTab={activeTab}
            studio={studio}
            readOnly={readOnly}
          />
        </ScrollArea>
      )}
    </div>
  )
}

export function StudioMobileDrawers({
  studio,
  canEdit,
  toolboxOpen,
  inspectorOpen,
  onToolboxOpenChange,
  onInspectorOpenChange,
}: {
  studio: StudioState
  canEdit: boolean
  toolboxOpen: boolean
  inspectorOpen: boolean
  onToolboxOpenChange: (open: boolean) => void
  onInspectorOpenChange: (open: boolean) => void
}) {
  return (
    <>
      <Drawer
        open={toolboxOpen}
        onOpenChange={onToolboxOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>Add Elsa Activity</DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <StudioToolboxPanel
              categorizedDescriptors={studio.catalog.categorizedDescriptors}
              isLoading={studio.catalog.isLoadingCatalog}
              readOnly={!canEdit}
              onAddActivity={(desc) => {
                studio.addActivityNode(desc)
                onToolboxOpenChange(false)
              }}
            />
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer
        open={inspectorOpen}
        onOpenChange={onInspectorOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="min-w-0 border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle className="truncate">
              {studio.selectedNode?.data.label || "Workflow Inspector"}
            </DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <StudioInspectorBody studio={studio} />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
