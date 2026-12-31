import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { DefinitionCloneModal } from "@/components/workflows/definitions/definition-clone-modal"
import {
  WorkflowCanvasSkeleton,
  WorkflowErrorState,
} from "@/components/workflows/shared/workflow-list-primitives"
import {
  ReadOnlyCanvasNotice,
  StudioCanvasSplitArea,
} from "@/components/workflows/studio/studio-canvas-split-area"
import { StudioMobileDrawers } from "@/components/workflows/studio/studio-inspector-panel"
import { StudioSubflowBreadcrumb } from "@/components/workflows/studio/studio-subflow-breadcrumb"
import { StudioTopBar } from "@/components/workflows/studio/studio-top-bar"
import { WorkflowRunTestModal } from "@/components/workflows/studio/workflow-run-test-modal"
import { useWorkflowStudio } from "@/hooks/use-workflow-studio"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

type StudioState = ReturnType<typeof useWorkflowStudio>

function useStudioCloneShortcut(studio: StudioState) {
  React.useEffect(() => {
    const canEdit = Boolean(studio.isEditableFlowchart && !studio.draftModel?.isReadonly)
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

function canvasSelectionHandlers(studio: StudioState, openInspector: () => void) {
  return {
    onSelectNode: (id: string | null) => {
      studio.setSelectedNodeId(id)
      studio.setSelectedEdgeId(null)
      if (id) openInspector()
    },
    onSelectEdge: (id: string | null) => {
      studio.setSelectedEdgeId(id)
      if (!id) return
      studio.setSelectedNodeId(null)
      openInspector()
    },
  }
}

function StudioWorkspaceLoaded({
  studio,
  definitionId,
}: Readonly<{
  studio: StudioState
  definitionId: string
}>) {
  const navigate = useNavigate()
  const [showToolbox, setShowToolbox] = React.useState(true)
  const [showInspector, setShowInspector] = React.useState(true)
  const [mobileToolboxOpen, setMobileToolboxOpen] = React.useState(false)
  const [mobileInspectorOpen, setMobileInspectorOpen] = React.useState(false)
  const [runModalOpen, setRunModalOpen] = React.useState(false)
  const [cloneOpen, setCloneOpen] = React.useState(false)

  const draftModel = studio.draftModel!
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
          isPublishing={studio.isPublishing}
          isEditableFlowchart={studio.isEditableFlowchart}
          showToolbox={showToolbox}
          showInspector={showInspector}
          onBack={() => void navigate({ to: "/workflows/definitions" })}
          onChangeName={(name) => studio.updateWorkflowMeta({ name })}
          onPublish={() => void studio.handleSave(true)}
          onRetrySave={studio.retrySave}
          onRetract={() => void studio.mutations.retractDefinition(defId)}
          onOpenTestRun={() => setRunModalOpen(true)}
          onClone={() => setCloneOpen(true)}
          onExportJson={() => void studio.mutations.exportDefinition(defId, draftModel.name)}
          onToggleToolbox={() => setShowToolbox((v) => !v)}
          onToggleInspector={() => setShowInspector((v) => !v)}
          onOpenInspectorTab={openInspectorTab}
        />
        <StudioSubflowBreadcrumb
          rootLabel={draftModel.name || "Workflow"}
          path={studio.subflowPath}
          activeKind={studio.activeKind}
          canSwitchKind={canEdit}
          onSwitchKind={studio.switchActiveSubflowKind}
          onNavigate={studio.navigateToSubflow}
        />
        {!canEdit && <ReadOnlyCanvasNotice isReadonly={draftModel.isReadonly} />}
        <StudioCanvasSplitArea
          studio={studio}
          definitionId={defId}
          canEdit={canEdit}
          showToolbox={showToolbox}
          showInspector={showInspector}
          {...canvasSelectionHandlers(studio, () => openInspectorTab("node"))}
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
        {cloneOpen && (
          <DefinitionCloneModal
            draft={draftModel}
            serialize={canEdit ? studio.buildSerializedModel : undefined}
            saveDefinition={studio.mutations.saveDefinition}
            onClose={() => setCloneOpen(false)}
          />
        )}
        <WorkflowRunTestModal
          open={runModalOpen}
          onOpenChange={setRunModalOpen}
          definitionId={defId}
          workflowName={draftModel.name}
          isPending={studio.mutations.isRunningWorkflow}
          onRun={(payload) => studio.mutations.runWorkflow(payload)}
          onOpenRunning={(newId) =>
            void navigate({ to: newId ? `/workflows/running/${newId}` : "/workflows/running" })
          }
        />
      </div>
    </ReactFlowProvider>
  )
}

export function WorkflowStudioWorkspace({ definitionId }: Readonly<{ definitionId: string }>) {
  const { t } = useTranslation()
  const studio = useWorkflowStudio(definitionId)
  useStudioCloneShortcut(studio)

  if (studio.isLoading) {
    return <WorkflowCanvasSkeleton label={t("workflows.dynamic.studioLoading")} />
  }
  if (studio.isError || !studio.draftModel) {
    return (
      <WorkflowErrorState
        title={t("workflows.dynamic.definitionMissing")}
        description={t("workflows.dynamic.definitionLoadFailed", { definitionId })}
        onRetry={studio.retryLoad}
      />
    )
  }

  return <StudioWorkspaceLoaded studio={studio} definitionId={definitionId} />
}
