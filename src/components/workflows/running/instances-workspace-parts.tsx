import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlayIcon } from "lucide-react"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { InstancesMobileList } from "@/components/workflows/running/instances-mobile-list"
import { InstancesTable } from "@/components/workflows/running/instances-table"
import {
  WorkflowErrorState,
  WorkflowListSkeleton,
} from "@/components/workflows/shared/workflow-list-primitives"

export function InstancesMainBody({
  isMobile,
  isLoading,
  isError,
  items,
  definitionNameById,
  selectedIds,
  onRetry,
  onToggleSelect,
  onToggleSelectAll,
  onPreviewRow,
  onInspectExecution,
  onCancel,
  onExport,
  onDelete,
}: Readonly<{
  isMobile: boolean
  isLoading: boolean
  isError: boolean
  items: WorkflowInstanceSummary[]
  definitionNameById: Map<string, string>
  selectedIds: Set<string>
  onRetry: () => void
  onToggleSelect: (id: string) => void
  onToggleSelectAll: () => void
  onPreviewRow: (item: WorkflowInstanceSummary) => void
  onInspectExecution: (instanceId: string) => void
  onCancel: (instanceId: string) => void
  onExport: (instanceId: string) => void
  onDelete: (item: WorkflowInstanceSummary) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (isLoading) return <WorkflowListSkeleton />
  if (isError) return <WorkflowErrorState onRetry={onRetry} />
  if (items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PlayIcon className="size-5" />
            </EmptyMedia>
            <EmptyTitle>
              {workflowT("workflows.text.no_workflow_instances_found", {
                defaultValue: "No workflow instances found",
              })}
            </EmptyTitle>
            <EmptyDescription>
              {workflowT(
                "workflows.text.executed_and_running_elsa_workflows_will_appear_here_with_live_status_",
                {
                  defaultValue:
                    "Executed and running Elsa workflows will appear here with live status and step traces.",
                }
              )}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
      {isMobile ? (
        <InstancesMobileList
          items={items}
          definitionNameById={definitionNameById}
          onPreviewRow={onPreviewRow}
          onInspectExecution={onInspectExecution}
        />
      ) : (
        <div className="p-4 md:px-6">
          <div className="overflow-hidden rounded-2xl border bg-card">
            <InstancesTable
              items={items}
              definitionNameById={definitionNameById}
              selectedIds={selectedIds}
              onToggleSelect={onToggleSelect}
              onToggleSelectAll={onToggleSelectAll}
              onPreviewRow={onPreviewRow}
              onInspectExecution={onInspectExecution}
              onCancel={onCancel}
              onExport={onExport}
              onDelete={onDelete}
            />
          </div>
        </div>
      )}
    </ScrollArea>
  )
}
