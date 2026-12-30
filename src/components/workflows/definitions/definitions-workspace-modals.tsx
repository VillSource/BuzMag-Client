import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import { DefinitionCreateModal } from "@/components/workflows/definitions/definition-create-modal"
import { DefinitionPreviewPanel } from "@/components/workflows/definitions/definition-preview-panel"
import { WorkflowConfirmDeleteDialog } from "@/components/workflows/shared/workflow-list-primitives"
import { WorkflowRunTestModal } from "@/components/workflows/studio/workflow-run-test-modal"
import type { useWorkflowDefinitionMutations } from "@/hooks/use-workflow-definitions"
import { createBlankWorkflowModel } from "@/lib/workflows/elsa-flowchart-codec"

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
        description={workflowT("workflowsUi.definitions.deleteConfirm.description", {
          name: deleteTarget?.name || deleteTarget?.definitionId || "",
        })}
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
        title={workflowT("workflowsUi.definitions.bulkDeleteConfirm.title", {
          count: selectedIds.size,
        })}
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
