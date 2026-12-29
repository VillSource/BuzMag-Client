import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { LockIcon } from "lucide-react"
import { WorkflowFlowCanvas } from "@/components/workflows/canvas/workflow-flow-canvas"
import {
  WorkflowCanvasSkeleton,
  WorkflowErrorState,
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
import { buildSubflowCanvasKey } from "@/lib/workflows/elsa-subworkflow"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

type StudioState = ReturnType<typeof useWorkflowStudio>

function resolveInsertAnchorLabel(studio: StudioState): string | null {
  if (!studio.seq.insertAfterNodeId) return null
  const anchor = studio.nodes.find((n) => n.id === studio.seq.insertAfterNodeId)
  if (!anchor) return null
  return `#${(anchor.data.sequenceMeta?.stepIndex ?? 0) + 1} ${anchor.data.label}`
}

function ReadOnlyCanvasNotice({ isReadonly }: Readonly<{ isReadonly?: boolean }>) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-2 border-b bg-amber-500/10 px-4 py-1.5 text-xs text-amber-800 dark:text-amber-300">
      <LockIcon className="size-3.5 shrink-0" />
      <span>
        {isReadonly
          ? t("workflows.text.code_first_read_only")
          : t("workflows.text.custom_root_read_only")}
      </span>
    </div>
  )
}

function resolveSelectedLabel(studio: StudioState): string | undefined {
  return studio.selectedEdge?.data?.portLabel || studio.selectedNode?.data.label
}

function StudioCanvasSplitArea(
  props: Readonly<{
    studio: StudioState
    definitionId: string
    canEdit: boolean
    showToolbox: boolean
    showInspector: boolean
    onSelectNode: (nodeId: string | null) => void
    onSelectEdge: (edgeId: string | null) => void
    onOpenMobileToolbox: () => void
    onOpenMobileInspector: () => void
    onOpenTestRun: () => void
  }>
) {
  const { studio, definitionId, canEdit } = props
  const canvasKey = buildSubflowCanvasKey(definitionId, studio.subflowPath)
  const handleDragStop = () =>
    studio.activeKind === "sequence"
      ? studio.seq.handleSequenceDragStop()
      : studio.history.markDirty()

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {!studio.isMobile && props.showToolbox && canEdit && (
        <aside className="flex w-[272px] shrink-0 flex-col border-r">
          <StudioToolboxPanel
            activeKind={studio.activeKind}
            categorizedDescriptors={studio.catalog.categorizedDescriptors}
            isLoading={studio.catalog.isLoadingCatalog}
            readOnly={!canEdit}
            insertAfterLabel={resolveInsertAnchorLabel(studio)}
            onClearInsertAfter={() => studio.seq.setInsertAfterNodeId(null)}
            onAddState={() => studio.sm.addStateNode()}
            onAddActivity={(desc) => studio.addActivityNode(desc)}
          />
        </aside>
      )}
      <WorkflowFlowCanvas
        nodes={studio.nodes}
        edges={studio.edges}
        canvasKey={canvasKey}
        layoutSyncKey={studio.elkLayoutTick}
        workflowKind={studio.activeKind}
        readOnly={!canEdit}
        layoutDirection={studio.layoutDirection}
        canUndo={studio.history.canUndo}
        canRedo={studio.history.canRedo}
        descriptorMap={studio.catalog.descriptorMap}
        onNodesChange={studio.onNodesChange}
        onEdgesChange={studio.onEdgesChange}
        onNodeDragStop={handleDragStop}
        onConnect={studio.onConnect}
        onSelectNode={props.onSelectNode}
        onSelectEdge={props.onSelectEdge}
        onDropActivity={(desc, pos) => studio.addActivityNode(desc, pos)}
        onDropState={(pos) => studio.sm.addStateNode(pos)}
        onAutoLayout={studio.runAutoLayout}
        onChangeLayoutDirection={(dir) => studio.runAutoLayout(dir)}
        onUndo={studio.handleUndo}
        onRedo={studio.handleRedo}
        onViewportChange={studio.setViewport}
      />
      {!studio.isMobile && props.showInspector && (
        <aside className="flex w-[360px] shrink-0 flex-col border-l">
          <StudioInspectorBody studio={studio} />
        </aside>
      )}
      {studio.isMobile && (
        <StudioMobileBottomBar
          activeKind={studio.activeKind}
          canEdit={canEdit}
          selectedNodeLabel={resolveSelectedLabel(studio)}
          isSaving={studio.mutations.isSaving}
          onOpenToolbox={props.onOpenMobileToolbox}
          onAddState={() => studio.sm.addStateNode()}
          onOpenInspector={props.onOpenMobileInspector}
          onAutoLayout={() => studio.runAutoLayout()}
          onOpenTestRun={props.onOpenTestRun}
          onPublish={() => void studio.handleSave(true)}
        />
      )}
    </div>
  )
}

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

export function WorkflowStudioWorkspace({ definitionId }: Readonly<{ definitionId: string }>) {
  const navigate = useNavigate()
  const studio = useWorkflowStudio(definitionId)
  useStudioCloneShortcut(studio)
  const [showToolbox, setShowToolbox] = React.useState(true)
  const [showInspector, setShowInspector] = React.useState(true)
  const [mobileToolboxOpen, setMobileToolboxOpen] = React.useState(false)
  const [mobileInspectorOpen, setMobileInspectorOpen] = React.useState(false)
  const [runModalOpen, setRunModalOpen] = React.useState(false)

  if (studio.isLoading) {
    return <WorkflowCanvasSkeleton label="Loading workflow studio..." />
  }
  if (studio.isError || !studio.draftModel) {
    return (
      <WorkflowErrorState
        title="Workflow definition not found"
        description={`Could not load workflow "${definitionId}" from the Elsa server.`}
        onRetry={studio.retryLoad}
      />
    )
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
          onSelectNode={(id) => {
            studio.setSelectedNodeId(id)
            studio.setSelectedEdgeId(null)
            if (id) openInspectorTab("node")
          }}
          onSelectEdge={(id) => {
            studio.setSelectedEdgeId(id)
            if (id) {
              studio.setSelectedNodeId(null)
              openInspectorTab("node")
            }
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
          onRun={(payload) => studio.mutations.runWorkflow(payload)}
          onOpenRunning={(newId) =>
            void navigate({ to: newId ? `/workflows/running/${newId}` : "/workflows/running" })
          }
        />
      </div>
    </ReactFlowProvider>
  )
}
