import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { InstanceDataView } from "@/components/workflows/running/instance-data-view"
import { InstanceFriendlyInspector } from "@/components/workflows/running/instance-friendly-inspector"
import { InstanceTransitionPanel } from "@/components/workflows/running/instance-transition-panel"
import type { useWorkflowInstanceExecutionViewer } from "@/hooks/use-workflow-instances"
import { countPayloadEntries } from "@/lib/workflows/elsa-instance-data-helpers"

export type InspectorPanelTab = "details" | "data"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function resolveActiveTransitionEdge(viewer: ViewerState) {
  return viewer.selectedGraphEdge?.data?.transition ? viewer.selectedGraphEdge : null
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
