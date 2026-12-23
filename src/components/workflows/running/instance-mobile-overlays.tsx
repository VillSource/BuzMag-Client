import {
  ListOrderedIcon,
  RefreshCwIcon,
  SlidersHorizontalIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { InstanceJournalTimeline } from "@/components/workflows/running/instance-journal-timeline"
import { InstanceNodeExecutionPanel } from "@/components/workflows/running/instance-node-execution-panel"
import { InstanceTransitionPanel } from "@/components/workflows/running/instance-transition-panel"
import type { useWorkflowInstanceExecutionViewer } from "@/hooks/use-workflow-instances"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function resolveActiveTransitionEdge(viewer: ViewerState) {
  return viewer.selectedGraphEdge?.data?.transition
    ? viewer.selectedGraphEdge
    : null
}

function resolveDetailsLabel(viewer: ViewerState): string {
  const edge = resolveActiveTransitionEdge(viewer)
  if (edge) return edge.data?.transition?.name || "Transition"
  return viewer.selectedGraphNode?.data.label || "Details"
}

export function InstanceInspectorContent({ viewer }: { viewer: ViewerState }) {
  if (!viewer.instance) return null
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
    <InstanceNodeExecutionPanel
      instance={viewer.instance}
      selectedNode={viewer.selectedGraphNode}
      executions={viewer.nodeExecutions}
      variables={viewer.variables}
      isLoadingExecutions={viewer.isLoadingNodeExecutions}
      onOpenSubflow={viewer.openSubflow}
    />
  )
}

export function InstanceMobileExecutionOverlays({
  viewer,
  journalOpen,
  inspectorOpen,
  onJournalOpenChange,
  onInspectorOpenChange,
  onSelectStep,
}: {
  viewer: ViewerState
  journalOpen: boolean
  inspectorOpen: boolean
  onJournalOpenChange: (open: boolean) => void
  onInspectorOpenChange: (open: boolean) => void
  onSelectStep: (activityId: string) => void
}) {
  if (!viewer.instance) return null
  const detailsLabel = resolveDetailsLabel(viewer)
  const drawerTitle = detailsLabel === "Details" ? "Execution Details" : detailsLabel

  return (
    <>
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border bg-card/95 p-1.5 shadow-lg backdrop-blur-md">
          <Button type="button" variant="default" size="sm" className="rounded-xl text-xs" onClick={() => onJournalOpenChange(true)}>
            <ListOrderedIcon className="size-3.5" />
            Steps ({viewer.journal.length})
          </Button>
          <Button type="button" variant="outline" size="sm" className="rounded-xl text-xs" onClick={() => onInspectorOpenChange(true)}>
            <SlidersHorizontalIcon className="size-3.5" />
            {detailsLabel}
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={viewer.refreshAll}>
            <RefreshCwIcon className="size-4" />
          </Button>
        </div>
      </div>

      <Drawer open={journalOpen} onOpenChange={onJournalOpenChange} swipeDirection="down" showSwipeHandle>
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>Execution Journal Steps</DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <InstanceJournalTimeline records={viewer.journal} selectedNodeId={viewer.selectedNodeId} onSelectActivityNode={onSelectStep} />
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer open={inspectorOpen} onOpenChange={onInspectorOpenChange} swipeDirection="down" showSwipeHandle>
        <DrawerContent className="[--drawer-height:86dvh]">
          <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
            <DrawerTitle>{drawerTitle}</DrawerTitle>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <InstanceInspectorContent viewer={viewer} />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
