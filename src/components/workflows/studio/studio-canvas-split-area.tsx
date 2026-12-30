import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { LockIcon } from "lucide-react"
import { WorkflowFlowCanvas } from "@/components/workflows/canvas/workflow-flow-canvas"
import { StudioInspectorBody } from "@/components/workflows/studio/studio-inspector-panel"
import { StudioMobileBottomBar } from "@/components/workflows/studio/studio-mobile-bottom-bar"
import { StudioToolboxPanel } from "@/components/workflows/studio/studio-toolbox-panel"
import type { useWorkflowStudio } from "@/hooks/use-workflow-studio"
import { buildSubflowCanvasKey } from "@/lib/workflows/elsa-subworkflow"

type StudioState = ReturnType<typeof useWorkflowStudio>

function resolveInsertAnchorLabel(studio: StudioState): string | null {
  if (!studio.seq.insertAfterNodeId) return null
  const anchor = studio.nodes.find((n) => n.id === studio.seq.insertAfterNodeId)
  if (!anchor) return null
  return `#${(anchor.data.sequenceMeta?.stepIndex ?? 0) + 1} ${anchor.data.label}`
}

function resolveSelectedLabel(studio: StudioState): string | undefined {
  return studio.selectedEdge?.data?.portLabel || studio.selectedNode?.data.label
}

export function ReadOnlyCanvasNotice({ isReadonly }: Readonly<{ isReadonly?: boolean }>) {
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

export function StudioCanvasSplitArea(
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
