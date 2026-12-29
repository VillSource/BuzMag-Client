import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import {
  BracesIcon,
  ListOrderedIcon,
  RefreshCwIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { countPayloadEntries } from "@/lib/workflows/elsa-instance-data-helpers"
import { InstanceDataView } from "@/components/workflows/running/instance-data-view"
import { InstanceExecutionStory } from "@/components/workflows/running/instance-execution-story"
import { InstanceFriendlyInspector } from "@/components/workflows/running/instance-friendly-inspector"
import { InstanceTransitionPanel } from "@/components/workflows/running/instance-transition-panel"
import type { useWorkflowInstanceExecutionViewer } from "@/hooks/use-workflow-instances"
import { formatTransitionLabel } from "@/lib/workflows/elsa-multi-kind"
import type { ExecutionStoryMilestone } from "@/lib/workflows/workflow-types"

export type InspectorPanelTab = "details" | "data"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function resolveActiveTransitionEdge(viewer: ViewerState) {
  return viewer.selectedGraphEdge?.data?.transition ? viewer.selectedGraphEdge : null
}

function resolveDetailsLabel(viewer: ViewerState): string {
  const edge = resolveActiveTransitionEdge(viewer)
  if (edge?.data?.transition) return formatTransitionLabel(edge.data.transition)
  return viewer.selectedGraphNode?.data.label || "Summary"
}

function InspectorTabBody({
  viewer,
  activeTab,
  onSelectEdge,
}: Readonly<{
  viewer: ViewerState
  activeTab: InspectorPanelTab
  onSelectEdge?: (edgeId: string) => void
}>) {
  if (!viewer.instance) return null
  if (activeTab === "data") {
    return <InstanceDataView instance={viewer.instance} variables={viewer.variables} />
  }
  const edge = resolveActiveTransitionEdge(viewer)
  if (edge) {
    return (
      <InstanceTransitionPanel
        instanceId={viewer.instance.id ?? ""}
        edge={edge}
        executionMap={viewer.executionMap}
        onOpenSubflow={viewer.openSubflow}
      />
    )
  }
  return (
    <InstanceFriendlyInspector
      instance={viewer.instance}
      summary={viewer.summary}
      selectedNode={viewer.selectedGraphNode}
      executions={viewer.nodeExecutions}
      variables={viewer.variables}
      isLoadingExecutions={viewer.isLoadingNodeExecutions}
      onOpenSubflow={viewer.openSubflow}
      onSelectEdge={onSelectEdge}
    />
  )
}

function resolveDrawerTitle(tab: InspectorPanelTab, detailsLabel: string): string {
  if (tab === "data") return "Variables, Properties & I/O"
  return detailsLabel === "Summary" ? "Run Summary & Details" : detailsLabel
}

export function InstanceInspectorContent({
  viewer,
  activeTab,
  onChangeTab,
  onSelectEdge,
  onClose,
}: Readonly<{
  viewer: ViewerState
  activeTab: InspectorPanelTab
  onChangeTab: (tab: InspectorPanelTab) => void
  onSelectEdge?: (edgeId: string) => void
  onClose?: () => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  if (!viewer.instance) return null
  const dataCount =
    viewer.variables.length + countPayloadEntries(viewer.instance.workflowState?.properties)

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="grid flex-1 grid-cols-2 rounded-lg bg-muted p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onChangeTab("details")}
            className={cn(
              "rounded-md px-2 py-1 font-medium transition-colors",
              activeTab === "details"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {workflowT("workflows.text.details", { defaultValue: "Details" })}
          </button>
          <button
            type="button"
            onClick={() => onChangeTab("data")}
            className={cn(
              "rounded-md px-2 py-1 font-medium transition-colors",
              activeTab === "data"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {_resumeT("workflows.text.resume_b0d3c9c4b2", { defaultValue: "Data (" })}
            {dataCount})
          </button>
        </div>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={workflowT("workflows.text.close_panel", { defaultValue: "Close panel" })}
            onClick={onClose}
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <InspectorTabBody viewer={viewer} activeTab={activeTab} onSelectEdge={onSelectEdge} />
      </div>
    </div>
  )
}

function MobileBottomDock(
  props: Readonly<{
    storyCount: number
    detailsLabel: string
    onOpenStory: () => void
    onOpenDetails: () => void
    onOpenData: () => void
    onRefresh: () => void
  }>
) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const { storyCount, detailsLabel, onOpenStory, onOpenDetails, onOpenData, onRefresh } = props
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border bg-card/95 p-1.5 shadow-lg backdrop-blur-md">
        <Button
          type="button"
          variant="default"
          size="sm"
          className="rounded-xl text-xs"
          onClick={onOpenStory}
        >
          <ListOrderedIcon className="size-3.5" />
          {_resumeT("workflows.text.resume_5004758896", { defaultValue: "Story (" })}
          {storyCount})
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl text-xs"
          onClick={onOpenDetails}
        >
          <SlidersHorizontalIcon className="size-3.5" />
          <span className="max-w-[90px] truncate">{detailsLabel}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl text-xs"
          onClick={onOpenData}
        >
          <BracesIcon className="size-3.5" />
          {workflowT("workflows.text.data", { defaultValue: "Data" })}
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onRefresh}>
          <RefreshCwIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}

export function InstanceMobileExecutionOverlays(
  props: Readonly<{
    viewer: ViewerState
    journalOpen: boolean
    inspectorOpen: boolean
    inspectorTab: InspectorPanelTab
    onJournalOpenChange: (open: boolean) => void
    onInspectorOpenChange: (open: boolean) => void
    onChangeInspectorTab: (tab: InspectorPanelTab) => void
    onSelectMilestone: (milestone: ExecutionStoryMilestone) => void
    onSelectStep: (activityId: string) => void
    onSelectEdge: (edgeId: string) => void
  }>
) {
  const { t: workflowT } = useWorkflowTranslation()
  const {
    viewer,
    journalOpen,
    inspectorOpen,
    inspectorTab,
    onJournalOpenChange,
    onInspectorOpenChange,
    onChangeInspectorTab,
    onSelectMilestone,
    onSelectStep,
    onSelectEdge,
  } = props
  if (!viewer.instance) return null
  const detailsLabel = resolveDetailsLabel(viewer)
  const drawerTitle = resolveDrawerTitle(inspectorTab, detailsLabel)

  return (
    <>
      <MobileBottomDock
        storyCount={viewer.story.length}
        detailsLabel={detailsLabel}
        onOpenStory={() => onJournalOpenChange(true)}
        onOpenDetails={() => {
          onChangeInspectorTab("details")
          onInspectorOpenChange(true)
        }}
        onOpenData={() => {
          onChangeInspectorTab("data")
          onInspectorOpenChange(true)
        }}
        onRefresh={viewer.refreshAll}
      />

      <Drawer
        open={journalOpen}
        onOpenChange={onJournalOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>
              {workflowT("workflows.text.execution_story_logs", {
                defaultValue: "Execution Story & Logs",
              })}
            </DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <InstanceExecutionStory
              milestones={viewer.story}
              rawJournal={viewer.journal}
              selectedNodeId={viewer.selectedNodeId}
              selectedEdgeId={viewer.selectedEdgeId}
              onSelectMilestone={onSelectMilestone}
              onSelectRawActivity={onSelectStep}
              onHoverTarget={viewer.setHoverTarget}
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
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>{drawerTitle}</DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <InstanceInspectorContent
              viewer={viewer}
              activeTab={inspectorTab}
              onChangeTab={onChangeInspectorTab}
              onSelectEdge={onSelectEdge}
            />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
