import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { InstancePreviewPanel } from "@/components/workflows/running/instance-preview-panel"
import { InstancesToolbar } from "@/components/workflows/running/instances-toolbar"
import { InstancesMainBody } from "@/components/workflows/running/instances-workspace-parts"
import {
  WorkflowConfirmDeleteDialog,
  WorkflowPageHeader,
  WorkflowPaginationBar,
} from "@/components/workflows/shared/workflow-list-primitives"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkflowDefinitionsList } from "@/hooks/use-workflow-definitions"
import {
  useWorkflowInstanceMutations,
  useWorkflowInstancesList,
} from "@/hooks/use-workflow-instances"
import type { WorkflowInstanceListFilters } from "@/lib/workflows/workflow-types"

function toggleInstanceSet(prev: Set<string>, id: string): Set<string> {
  const next = new Set(prev)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

function InstancesWorkspaceOverlays({
  mutations,
  previewItem,
  setPreviewItem,
  deleteTarget,
  setDeleteTarget,
  bulkDeleteOpen,
  setBulkDeleteOpen,
  selectedIds,
  clearSelection,
  definitionNameById,
  onInspectInstance,
  onOpenDefinition,
}: Readonly<{
  mutations: ReturnType<typeof useWorkflowInstanceMutations>
  previewItem: WorkflowInstanceSummary | null
  setPreviewItem: (item: WorkflowInstanceSummary | null) => void
  deleteTarget: WorkflowInstanceSummary | null
  setDeleteTarget: (item: WorkflowInstanceSummary | null) => void
  bulkDeleteOpen: boolean
  setBulkDeleteOpen: (open: boolean) => void
  selectedIds: Set<string>
  clearSelection: () => void
  definitionNameById: Map<string, string>
  onInspectInstance: (instanceId: string) => void
  onOpenDefinition: (definitionId: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <>
      <InstancePreviewPanel
        summary={previewItem}
        workflowTitle={
          previewItem?.definitionId ? definitionNameById.get(previewItem.definitionId) : undefined
        }
        open={Boolean(previewItem)}
        onOpenChange={(open) => !open && setPreviewItem(null)}
        onInspectExecution={onInspectInstance}
        onOpenDefinition={onOpenDefinition}
        onCancel={(id) => void mutations.cancelInstance(id)}
        onExport={(id) => void mutations.exportInstance(id)}
        onDelete={(item) => {
          setPreviewItem(null)
          setDeleteTarget(item)
        }}
      />

      <WorkflowConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={workflowT("workflows.text.delete_workflow_instance", {
          defaultValue: "Delete workflow instance?",
        })}
        description={workflowT(
          "workflows.text.this_permanently_removes_this_execution_instance_and_its_journal_histo",
          {
            defaultValue:
              "This permanently removes this execution instance and its journal history.",
          }
        )}
        isPending={mutations.isMutatingInstance}
        onConfirm={() => {
          if (deleteTarget?.id) {
            void mutations.deleteInstance(deleteTarget.id).then(() => setDeleteTarget(null))
          }
        }}
      />

      <WorkflowConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={workflowT("workflowsUi.running.bulkDeleteConfirm.title", {
          count: selectedIds.size,
        })}
        description={workflowT(
          "workflows.text.this_permanently_removes_all_selected_workflow_instances",
          { defaultValue: "This permanently removes all selected workflow instances." }
        )}
        isPending={mutations.isMutatingInstance}
        onConfirm={() =>
          void mutations.bulkDeleteInstances([...selectedIds]).then(() => {
            clearSelection()
            setBulkDeleteOpen(false)
          })
        }
      />
    </>
  )
}

function useInstancesWorkspaceData() {
  const [filters, setFilters] = React.useState<WorkflowInstanceListFilters>({
    page: 1,
    pageSize: 20,
    searchTerm: "",
    status: "all",
    subStatus: "all",
    definitionId: "all",
  })
  const debouncedSearch = useDebouncedValue(filters.searchTerm, 280)
  const queryFilters = React.useMemo(
    () => ({ ...filters, searchTerm: debouncedSearch }),
    [debouncedSearch, filters]
  )

  const instancesQuery = useWorkflowInstancesList(queryFilters)
  const defsQuery = useWorkflowDefinitionsList({
    page: 1,
    pageSize: 100,
    searchTerm: "",
    statusFilter: "all",
    labelId: "all",
  })
  const mutations = useWorkflowInstanceMutations()

  const definitionNameById = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const def of defsQuery.paged.items) {
      if (def.definitionId && def.name) map.set(def.definitionId, def.name)
    }
    return map
  }, [defsQuery.paged.items])

  return {
    filters,
    setFilters,
    instancesQuery,
    defsQuery,
    mutations,
    definitionNameById,
  }
}

export function WorkflowInstancesWorkspace() {
  const { t: workflowT } = useWorkflowTranslation()
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const { filters, setFilters, instancesQuery, defsQuery, mutations, definitionNameById } =
    useInstancesWorkspaceData()

  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [previewItem, setPreviewItem] = React.useState<WorkflowInstanceSummary | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<WorkflowInstanceSummary | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false)

  const items = instancesQuery.paged.items
  const inspectInstance = (instanceId: string) =>
    void navigate({
      to: "/workflows/running/$instanceId",
      params: { instanceId },
    })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <WorkflowPageHeader
        title={workflowT("workflows.text.running_executed_workflows", {
          defaultValue: "Running & Executed Workflows",
        })}
        description={workflowT(
          "workflows.text.monitor_live_workflow_runs_inspect_step_execution_paths_and_diagnose_i",
          {
            defaultValue:
              "Monitor live workflow runs, inspect step execution paths, and diagnose incidents.",
          }
        )}
      />
      <InstancesToolbar
        filters={filters}
        definitions={defsQuery.paged.items}
        selectedCount={selectedIds.size}
        isFetching={instancesQuery.isFetching}
        isMutating={mutations.isMutatingInstance}
        onChangeFilters={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onRefresh={() => void instancesQuery.refetch()}
        onBulkCancel={() =>
          void mutations.bulkCancelInstances([...selectedIds]).then(() => setSelectedIds(new Set()))
        }
        onBulkDelete={() => setBulkDeleteOpen(true)}
      />

      <InstancesMainBody
        isMobile={isMobile}
        isLoading={instancesQuery.isLoading}
        isError={instancesQuery.isError}
        items={items}
        definitionNameById={definitionNameById}
        selectedIds={selectedIds}
        onRetry={() => void instancesQuery.refetch()}
        onToggleSelect={(id) => setSelectedIds((p) => toggleInstanceSet(p, id))}
        onToggleSelectAll={() => {
          const ids = items.map((i) => i.id).filter(Boolean) as string[]
          const all = ids.length > 0 && ids.every((id) => selectedIds.has(id))
          setSelectedIds(all ? new Set() : new Set(ids))
        }}
        onPreviewRow={setPreviewItem}
        onInspectExecution={inspectInstance}
        onCancel={(id) => void mutations.cancelInstance(id)}
        onExport={(id) => void mutations.exportInstance(id)}
        onDelete={setDeleteTarget}
      />

      <WorkflowPaginationBar
        page={filters.page}
        pageSize={filters.pageSize}
        totalCount={instancesQuery.paged.totalCount}
        onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
      />

      <InstancesWorkspaceOverlays
        mutations={mutations}
        previewItem={previewItem}
        setPreviewItem={setPreviewItem}
        deleteTarget={deleteTarget}
        setDeleteTarget={setDeleteTarget}
        bulkDeleteOpen={bulkDeleteOpen}
        setBulkDeleteOpen={setBulkDeleteOpen}
        selectedIds={selectedIds}
        clearSelection={() => setSelectedIds(new Set())}
        definitionNameById={definitionNameById}
        onInspectInstance={inspectInstance}
        onOpenDefinition={(definitionId) =>
          void navigate({
            to: "/workflows/definitions/$definitionId",
            params: { definitionId },
          })
        }
      />
    </div>
  )
}
