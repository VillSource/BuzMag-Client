import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { BracesIcon, ListOrderedIcon, RefreshCwIcon, SlidersHorizontalIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { InstanceExecutionStory } from "@/components/workflows/running/instance-execution-story"
import {
  InstanceInspectorContent,
  type InspectorPanelTab,
} from "@/components/workflows/running/instance-inspector-content"
import type { useWorkflowInstanceExecutionViewer } from "@/hooks/use-workflow-instances"
import { formatTransitionLabel } from "@/lib/workflows/elsa-multi-kind"
import type { ExecutionStoryMilestone } from "@/lib/workflows/workflow-types"

export {
  InstanceInspectorContent,
  type InspectorPanelTab,
} from "@/components/workflows/running/instance-inspector-content"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function resolveDetailsLabel(viewer: ViewerState): string {
  const edge = viewer.selectedGraphEdge?.data?.transition ? viewer.selectedGraphEdge : null
  if (edge?.data?.transition) return formatTransitionLabel(edge.data.transition)
  return viewer.selectedGraphNode?.data.label || "Summary"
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
  const drawerTitle =
    inspectorTab === "data" ? workflowT("workflows.text.variables_properties_io") : detailsLabel
  const displayedTitle =
    drawerTitle === "Summary" ? workflowT("workflows.text.run_summary_details") : drawerTitle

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
            <DrawerTitle>{displayedTitle}</DrawerTitle>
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
