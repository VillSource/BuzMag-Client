import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { LockIcon } from "lucide-react"
import { WorkflowFlowCanvas } from "@/components/workflows/canvas/workflow-flow-canvas"
import {
  WorkflowErrorState,
  WorkflowListSkeleton,
} from "@/components/workflows/shared/workflow-list-primitives"
import {
  StudioInspectorBody,
  StudioMobileDrawers,
} from "@/components/workflows/studio/studio-inspector-panel"
import { StudioMobileBottomBar } from "@/components/workflows/studio/studio-mobile-bottom-bar"
import { StudioSubflowBreadcrumb } from "@/components/workflows/studio/studio-subflow-breadcrumb"
import { StudioToolboxPanel } from "@/components/workflows/studio/studio-toolbox-panel"
import { StudioTopBar } from "@/components/workflows/studio/studio-top-bar"
import { WorkflowRunTestModal } from "@/components/workflows/studio/workflow-run-test-modal"
import { useWorkflowStudio } from "@/hooks/use-workflow-studio"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

function ReadOnlyCanvasNotice({ isReadonly }: { isReadonly?: boolean }) {
  return (
    <div className="flex items-center gap-2 border-b bg-amber-500/10 px-4 py-1.5 text-xs text-amber-800 dark:text-amber-300">
      <LockIcon className="size-3.5 shrink-0" />
      <span>
        {isReadonly
          ? "Read-only code-first workflow definition — visual graph projected automatically."
          : "Custom root container projected in visual read-only mode. Use the JSON tab to inspect or convert."}
      </span>
    </div>
  )
}

function StudioCanvasSplitArea({
  studio,
  canEdit,
  showToolbox,
  showInspector,
  onSelectNode,
  onOpenMobileToolbox,
  onOpenMobileInspector,
  onOpenTestRun,
}: {
  studio: ReturnType<typeof useWorkflowStudio>
  canEdit: boolean
  showToolbox: boolean
  showInspector: boolean
  onSelectNode: (nodeId: string | null) => void
  onOpenMobileToolbox: () => void
  onOpenMobileInspector: () => void
  onOpenTestRun: () => void
}) {
  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {!studio.isMobile && showToolbox && canEdit && (
        <aside className="flex w-[272px] shrink-0 flex-col border-r">
          <StudioToolboxPanel
            categorizedDescriptors={studio.catalog.categorizedDescriptors}
            isLoading={studio.catalog.isLoadingCatalog}
            readOnly={!canEdit}
            onAddActivity={(desc) => studio.addActivityNode(desc)}
          />
        </aside>
      )}

      <WorkflowFlowCanvas
        nodes={studio.nodes}
        edges={studio.edges}
        readOnly={!canEdit}
        defaultViewport={studio.viewport}
        layoutDirection={studio.layoutDirection}
        canUndo={studio.history.canUndo}
        canRedo={studio.history.canRedo}
        descriptorMap={studio.catalog.descriptorMap}
        onNodesChange={studio.onNodesChange}
        onEdgesChange={studio.onEdgesChange}
        onNodeDragStop={() => studio.history.markDirty()}
        onConnect={studio.onConnect}
        onSelectNode={onSelectNode}
        onDropActivity={(desc, pos) => studio.addActivityNode(desc, pos)}
        onAutoLayout={studio.runAutoLayout}
        onChangeLayoutDirection={(dir) => studio.runAutoLayout(dir)}
        onUndo={studio.handleUndo}
        onRedo={studio.handleRedo}
        onViewportChange={studio.setViewport}
      />

      {!studio.isMobile && showInspector && (
        <aside className="flex w-[360px] shrink-0 flex-col border-l">
          <StudioInspectorBody studio={studio} />
        </aside>
      )}

      {studio.isMobile && (
        <StudioMobileBottomBar
          canEdit={canEdit}
          selectedNodeLabel={studio.selectedNode?.data.label}
          isSaving={studio.mutations.isSaving}
          onOpenToolbox={onOpenMobileToolbox}
          onOpenInspector={onOpenMobileInspector}
          onAutoLayout={() => studio.runAutoLayout()}
          onOpenTestRun={onOpenTestRun}
          onPublish={() => void studio.handleSave(true)}
        />
      )}
    </div>
  )
}

function useStudioCloneShortcut(studio: ReturnType<typeof useWorkflowStudio>) {
  React.useEffect(() => {
    const canEdit = Boolean(
      studio.isEditableFlowchart && !studio.draftModel?.isReadonly
    )
    if (!canEdit) return
    const onKeyDown = (event: KeyboardEvent) => {
      const isMod = event.ctrlKey || event.metaKey
      if (isMod && event.key.toLowerCase() === "d" && studio.selectedNodeId) {
        event.preventDefault()
        studio.cloneSelectedNode(studio.selectedNodeId)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [studio])
}

export function WorkflowStudioWorkspace({
  definitionId,
}: {
  definitionId: string
}) {
  const navigate = useNavigate()
  const studio = useWorkflowStudio(definitionId)
  useStudioCloneShortcut(studio)
  const [showToolbox, setShowToolbox] = React.useState(true)
  const [showInspector, setShowInspector] = React.useState(true)
  const [mobileToolboxOpen, setMobileToolboxOpen] = React.useState(false)
  const [mobileInspectorOpen, setMobileInspectorOpen] = React.useState(false)
  const [runModalOpen, setRunModalOpen] = React.useState(false)

  if (studio.isLoading) return <WorkflowListSkeleton rows={8} />
  if (studio.isError || !studio.draftModel) {
    return <WorkflowErrorState title="Workflow definition not found" description={`Could not load workflow "${definitionId}" from the Elsa server.`} onRetry={() => studio.catalog.refetchCatalog()} />
  }

  const { draftModel } = studio
  const defId = draftModel.definitionId ?? definitionId
  const canEdit = Boolean(studio.isEditableFlowchart && !draftModel.isReadonly)

  const openInspectorTab = (tab: StudioInspectorTab) => {
    studio.setInspectorTab(tab)
    if (studio.isMobile) setMobileInspectorOpen(true)
    else setShowInspector(true)
  }

  return (
    <ReactFlowProvider>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
        <StudioTopBar
          model={draftModel}
          isMobile={studio.isMobile}
          saveStatus={studio.saveStatus}
          lastSavedAt={studio.lastSavedAt}
          isSaving={studio.mutations.isSaving}
          isEditableFlowchart={studio.isEditableFlowchart}
          showToolbox={showToolbox}
          showInspector={showInspector}
          onBack={() => void navigate({ to: "/workflows/definitions" })}
          onChangeName={(name) => studio.updateWorkflowMeta({ name })}
          onPublish={() => void studio.handleSave(true)}
          onRetrySave={studio.retrySave}
          onRetract={() => void studio.mutations.retractDefinition(defId)}
          onOpenTestRun={() => setRunModalOpen(true)}
          onExportJson={() =>
            void studio.mutations.exportDefinition(defId, draftModel.name)
          }
          onToggleToolbox={() => setShowToolbox((v) => !v)}
          onToggleInspector={() => setShowInspector((v) => !v)}
          onOpenInspectorTab={openInspectorTab}
        />

        <StudioSubflowBreadcrumb
          rootLabel={draftModel.name || "Workflow"}
          path={studio.subflowPath}
          onNavigate={studio.navigateToSubflow}
        />

        {!canEdit && <ReadOnlyCanvasNotice isReadonly={draftModel.isReadonly} />}

        <StudioCanvasSplitArea
          studio={studio}
          canEdit={canEdit}
          showToolbox={showToolbox}
          showInspector={showInspector}
          onSelectNode={(nodeId) => {
            studio.setSelectedNodeId(nodeId)
            if (nodeId) openInspectorTab("node")
          }}
          onOpenMobileToolbox={() => setMobileToolboxOpen(true)}
          onOpenMobileInspector={() => setMobileInspectorOpen(true)}
          onOpenTestRun={() => setRunModalOpen(true)}
        />

        {studio.isMobile && (
          <StudioMobileDrawers
            studio={studio}
            canEdit={canEdit}
            toolboxOpen={mobileToolboxOpen}
            inspectorOpen={mobileInspectorOpen}
            onToolboxOpenChange={setMobileToolboxOpen}
            onInspectorOpenChange={setMobileInspectorOpen}
          />
        )}

        <WorkflowRunTestModal
          open={runModalOpen}
          onOpenChange={setRunModalOpen}
          definitionId={defId}
          workflowName={draftModel.name}
          isPending={studio.mutations.isRunningWorkflow}
          onRun={async (payload) => {
            const newId = await studio.mutations.runWorkflow(payload)
            setRunModalOpen(false)
            void navigate({ to: newId ? `/workflows/running/${newId}` : "/workflows/running" })
          }}
        />
      </div>
    </ReactFlowProvider>
  )
}
