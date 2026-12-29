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
import { DefinitionCreateModal } from "@/components/workflows/definitions/definition-create-modal"
import { DefinitionPreviewPanel } from "@/components/workflows/definitions/definition-preview-panel"
import { DefinitionsMobileList } from "@/components/workflows/definitions/definitions-mobile-list"
import { DefinitionsTable } from "@/components/workflows/definitions/definitions-table"
import {
  WorkflowConfirmDeleteDialog,
  WorkflowErrorState,
  WorkflowListSkeleton,
} from "@/components/workflows/shared/workflow-list-primitives"
import { WorkflowRunTestModal } from "@/components/workflows/studio/workflow-run-test-modal"
import type { useWorkflowDefinitionMutations } from "@/hooks/use-workflow-definitions"
import { createBlankWorkflowModel } from "@/lib/workflows/elsa-flowchart-codec"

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
  onRunTest: (item: LinkedWorkflowDefinitionSummary) => void
  onPublish: (definitionId: string) => void
  onRetract: (definitionId: string) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
  onDelete: (item: LinkedWorkflowDefinitionSummary) => void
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

  return (
    <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
      {isMobile ? (
        <DefinitionsMobileList
          items={items}
          onPreviewRow={onPreviewRow}
          onOpenStudio={onOpenStudio}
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

export function DefinitionsActionModals({
  mutations,
  createOpen,
  setCreateOpen,
  previewItem,
  setPreviewItem,
  runTarget,
  setRunTarget,
  setDeleteTarget,
  openStudio,
  navigateToRunning,
  onExport,
}: Readonly<{
  mutations: ReturnType<typeof useWorkflowDefinitionMutations>
  createOpen: boolean
  setCreateOpen: (open: boolean) => void
  previewItem: LinkedWorkflowDefinitionSummary | null
  setPreviewItem: (item: LinkedWorkflowDefinitionSummary | null) => void
  runTarget: LinkedWorkflowDefinitionSummary | null
  setRunTarget: (item: LinkedWorkflowDefinitionSummary | null) => void
  setDeleteTarget: (item: LinkedWorkflowDefinitionSummary | null) => void
  openStudio: (definitionId: string) => void
  navigateToRunning: (instanceId: string | null) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
}>) {
  return (
    <>
      <DefinitionCreateModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        isPending={mutations.isSaving}
        onCreate={async (input) => {
          const saved = await mutations.saveDefinition({
            model: createBlankWorkflowModel(input),
            publish: false,
          })
          const targetId =
            (saved as { definitionId?: string } | null | undefined)?.definitionId ??
            input.definitionId
          setCreateOpen(false)
          if (targetId) openStudio(targetId)
        }}
      />

      <DefinitionPreviewPanel
        summary={previewItem}
        open={Boolean(previewItem)}
        onOpenChange={(open) => !open && setPreviewItem(null)}
        onOpenStudio={openStudio}
        onRunTest={setRunTarget}
        onPublish={(id) => void mutations.publishDefinition(id)}
        onRetract={(id) => void mutations.retractDefinition(id)}
        onExport={onExport}
        onDelete={(item) => {
          setPreviewItem(null)
          setDeleteTarget(item)
        }}
      />

      <WorkflowRunTestModal
        open={Boolean(runTarget)}
        onOpenChange={(open) => !open && setRunTarget(null)}
        definitionId={runTarget?.definitionId ?? runTarget?.id ?? ""}
        workflowName={runTarget?.name}
        isPending={mutations.isRunningWorkflow}
        onRun={(payload) => mutations.runWorkflow(payload)}
        onOpenRunning={navigateToRunning}
      />
    </>
  )
}

export function DefinitionsDeleteDialogs({
  mutations,
  deleteTarget,
  setDeleteTarget,
  bulkDeleteOpen,
  setBulkDeleteOpen,
  selectedIds,
  clearSelection,
}: Readonly<{
  mutations: ReturnType<typeof useWorkflowDefinitionMutations>
  deleteTarget: LinkedWorkflowDefinitionSummary | null
  setDeleteTarget: (item: LinkedWorkflowDefinitionSummary | null) => void
  bulkDeleteOpen: boolean
  setBulkDeleteOpen: (open: boolean) => void
  selectedIds: Set<string>
  clearSelection: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <>
      <WorkflowConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={workflowT("workflows.text.delete_workflow_definition_2", {
          defaultValue: "Delete workflow definition?",
        })}
        description={`Permanently delete "${deleteTarget?.name || deleteTarget?.definitionId}"?`}
        isPending={mutations.isMutatingList}
        onConfirm={() => {
          const id = deleteTarget?.definitionId ?? deleteTarget?.id
          if (id) {
            void mutations.deleteDefinition(id).then(() => setDeleteTarget(null))
          }
        }}
      />

      <WorkflowConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selectedIds.size} selected workflows?`}
        description={workflowT(
          "workflows.text.this_permanently_deletes_all_versions_of_the_selected_definitions",
          { defaultValue: "This permanently deletes all versions of the selected definitions." }
        )}
        isPending={mutations.isMutatingList}
        onConfirm={() =>
          void mutations.bulkDeleteDefinitions([...selectedIds]).then(() => {
            clearSelection()
            setBulkDeleteOpen(false)
          })
        }
      />
    </>
  )
}
