import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { GitBranchIcon, PlusIcon } from "lucide-react"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { DefinitionsMobileList } from "@/components/workflows/definitions/definitions-mobile-list"
import { DefinitionsTable } from "@/components/workflows/definitions/definitions-table"
import {
  WorkflowErrorState,
  WorkflowListSkeleton,
} from "@/components/workflows/shared/workflow-list-primitives"

export {
  DefinitionsActionModals,
  DefinitionsDeleteDialogs,
} from "@/components/workflows/definitions/definitions-workspace-modals"

function DefinitionsEmptyState({ onOpenCreate }: Readonly<{ onOpenCreate: () => void }>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <GitBranchIcon className="size-5" />
          </EmptyMedia>
          <EmptyTitle>
            {workflowT("workflows.text.no_workflow_definitions_yet", {
              defaultValue: "No workflow definitions yet",
            })}
          </EmptyTitle>
          <EmptyDescription>
            {workflowT(
              "workflows.text.create_your_first_visual_elsa_workflow_or_import_an_existing_workflow_",
              {
                defaultValue:
                  "Create your first visual Elsa workflow or import an existing .workflow.json file.",
              }
            )}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="sm" onClick={onOpenCreate}>
            <PlusIcon className="size-3.5" />
            {workflowT("workflows.text.create_first_workflow", {
              defaultValue: "Create First Workflow",
            })}
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

export function DefinitionsMainBody({
  isMobile,
  isLoading,
  isError,
  items,
  selectedIds,
  onRetry,
  onOpenCreate,
  onToggleSelect,
  onToggleSelectAll,
  onPreviewRow,
  onOpenStudio,
  onClone,
  onRunTest,
  onPublish,
  onRetract,
  onExport,
  onDelete,
}: Readonly<{
  isMobile: boolean
  isLoading: boolean
  isError: boolean
  items: LinkedWorkflowDefinitionSummary[]
  selectedIds: Set<string>
  onRetry: () => void
  onOpenCreate: () => void
  onToggleSelect: (id: string) => void
  onToggleSelectAll: () => void
  onPreviewRow: (item: LinkedWorkflowDefinitionSummary) => void
  onOpenStudio: (definitionId: string) => void
  onClone: (item: LinkedWorkflowDefinitionSummary) => void
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
  onDelete: (item: LinkedWorkflowDefinitionSummary) => void
}>) {
  if (isLoading) return <WorkflowListSkeleton />
  if (isError) return <WorkflowErrorState onRetry={onRetry} />
  if (items.length === 0) return <DefinitionsEmptyState onOpenCreate={onOpenCreate} />

  return (
    <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
      {isMobile ? (
        <DefinitionsMobileList
          items={items}
          onPreviewRow={onPreviewRow}
          onOpenStudio={onOpenStudio}
          onClone={onClone}
          onRunTest={onRunTest}
        />
      ) : (
        <div className="p-4 md:px-6">
          <div className="overflow-hidden rounded-2xl border bg-card">
            <DefinitionsTable
              items={items}
              selectedIds={selectedIds}
              onToggleSelect={onToggleSelect}
              onToggleSelectAll={onToggleSelectAll}
              onPreviewRow={onPreviewRow}
              onOpenStudio={onOpenStudio}
              onClone={onClone}
              onRunTest={onRunTest}
              onPublish={onPublish}
              onRetract={onRetract}
              onExport={onExport}
              onDelete={onDelete}
            />
          </div>
        </div>
      )}
    </ScrollArea>
  )
}
