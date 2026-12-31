import { ListCloneModal } from "./definition-clone-modal"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import i18n from "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import type { WorkflowDefinitionModel } from "@/api/generated/types/WorkflowDefinitionModel"
import { toast } from "@/components/ui/toast"
import { DefinitionsToolbar } from "@/components/workflows/definitions/definitions-toolbar"
import {
  DefinitionsActionModals,
  DefinitionsDeleteDialogs,
  DefinitionsMainBody,
} from "@/components/workflows/definitions/definitions-workspace-parts"
import {
  WorkflowPageHeader,
  WorkflowPaginationBar,
} from "@/components/workflows/shared/workflow-list-primitives"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useWorkflowDefinitionMutations,
  useWorkflowDefinitionsList,
} from "@/hooks/use-workflow-definitions"
import { useWorkflowLabelsQuery } from "@/hooks/use-workflow-labels"
import type { WorkflowDefinitionListFilters } from "@/lib/workflows/workflow-types"

async function parseAndImportFile(
  file: File,
  importFn: (model: WorkflowDefinitionModel) => Promise<unknown>,
  openStudio: (definitionId: string) => void
) {
  try {
    const parsed = JSON.parse(await file.text()) as WorkflowDefinitionModel
    const rawImported = await importFn(parsed)
    const imported =
      rawImported && typeof rawImported === "object"
        ? (rawImported as Record<string, unknown>)
        : null
    const importedId =
      typeof imported?.definitionId === "string" ? imported.definitionId : parsed.definitionId
    if (importedId) openStudio(importedId)
  } catch {
    toast.add({
      type: "error",
      title: i18n.t("workflows.text.invalid_json"),
      description: i18n.t("workflows.text.invalid_json_description"),
    })
  }
}

function toggleSetMember(prev: Set<string>, id: string): Set<string> {
  const next = new Set(prev)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

function toggleAllDefinitions(
  items: LinkedWorkflowDefinitionSummary[],
  selectedIds: Set<string>
): Set<string> {
  const ids = items
    .filter((i) => !i.isReadonly && Boolean(i.definitionId))
    .map((i) => i.definitionId as string)
  const all = ids.length > 0 && ids.every((id) => selectedIds.has(id))
  return all ? new Set() : new Set(ids)
}

function useDefinitionsWorkspaceData() {
  const [filters, setFilters] = React.useState<WorkflowDefinitionListFilters>({
    page: 1,
    pageSize: 20,
    searchTerm: "",
    statusFilter: "all",
    labelId: "all",
  })
  const debouncedSearch = useDebouncedValue(filters.searchTerm, 280)
  const queryFilters = React.useMemo(
    () => ({ ...filters, searchTerm: debouncedSearch }),
    [debouncedSearch, filters]
  )
  const listQuery = useWorkflowDefinitionsList(queryFilters)
  const { labels } = useWorkflowLabelsQuery()
  const mutations = useWorkflowDefinitionMutations()

  return { filters, setFilters, listQuery, labels, mutations }
}

function useDefinitionsWorkspaceState() {
  const data = useDefinitionsWorkspaceData()
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [createOpen, setCreateOpen] = React.useState(false)
  const [previewItem, setPreviewItem] = React.useState<LinkedWorkflowDefinitionSummary | null>(null)
  const [cloneTarget, setCloneTarget] = React.useState<LinkedWorkflowDefinitionSummary | null>(null)
  const [runTarget, setRunTarget] = React.useState<LinkedWorkflowDefinitionSummary | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LinkedWorkflowDefinitionSummary | null>(
    null
  )
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false)

  return {
    ...data,
    selectedIds,
    setSelectedIds,
    createOpen,
    setCreateOpen,
    previewItem,
    setPreviewItem,
    cloneTarget,
    setCloneTarget,
    runTarget,
    setRunTarget,
    deleteTarget,
    setDeleteTarget,
    bulkDeleteOpen,
    setBulkDeleteOpen,
  }
}

function DefinitionsWorkspaceOverlays({
  ws,
  openStudio,
  navigateToRunning,
  onExport,
}: Readonly<{
  ws: ReturnType<typeof useDefinitionsWorkspaceState>
  openStudio: (definitionId: string) => void
  navigateToRunning: (instanceId: string | null) => void
  onExport: (item: LinkedWorkflowDefinitionSummary) => void
}>) {
  return (
    <>
      {ws.cloneTarget && (
        <ListCloneModal
          item={ws.cloneTarget}
          published={ws.filters.statusFilter === "published"}
          saveDefinition={ws.mutations.saveDefinition}
          onClose={() => ws.setCloneTarget(null)}
        />
      )}
      <DefinitionsActionModals
        mutations={ws.mutations}
        createOpen={ws.createOpen}
        setCreateOpen={ws.setCreateOpen}
        previewItem={ws.previewItem}
        setPreviewItem={ws.setPreviewItem}
        runTarget={ws.runTarget}
        setRunTarget={ws.setRunTarget}
        setDeleteTarget={ws.setDeleteTarget}
        openStudio={openStudio}
        navigateToRunning={navigateToRunning}
        onExport={onExport}
      />
      <DefinitionsDeleteDialogs
        mutations={ws.mutations}
        deleteTarget={ws.deleteTarget}
        setDeleteTarget={ws.setDeleteTarget}
        bulkDeleteOpen={ws.bulkDeleteOpen}
        setBulkDeleteOpen={ws.setBulkDeleteOpen}
        selectedIds={ws.selectedIds}
        clearSelection={() => ws.setSelectedIds(new Set())}
      />
    </>
  )
}

export function WorkflowDefinitionsWorkspace() {
  const { t: workflowT } = useWorkflowTranslation()
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const ws = useDefinitionsWorkspaceState()
  const items = ws.listQuery.paged.items

  const openStudio = (definitionId: string) =>
    void navigate({
      to: "/workflows/definitions/$definitionId",
      params: { definitionId },
    })
  const handleExport = (item: LinkedWorkflowDefinitionSummary) => {
    const id = item.definitionId ?? item.id
    if (id) void ws.mutations.exportDefinition(id, item.name)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <WorkflowPageHeader
        title={workflowT("workflows.text.workflow_definitions", {
          defaultValue: "Workflow Definitions",
        })}
        description={workflowT(
          "workflows.text.design_publish_and_test_data_driven_elsa_workflows_with_react_flow_stu",
          {
            defaultValue:
              "Design, publish, and test data-driven Elsa Workflows with React Flow Studio.",
          }
        )}
      />
      <DefinitionsToolbar
        filters={ws.filters}
        labels={ws.labels}
        selectedCount={ws.selectedIds.size}
        isMutating={ws.mutations.isMutatingList}
        onChangeFilters={(patch) => ws.setFilters((p) => ({ ...p, ...patch }))}
        onOpenCreate={() => ws.setCreateOpen(true)}
        onImportFile={(file) =>
          void parseAndImportFile(file, ws.mutations.importWorkflowJson, openStudio)
        }
        onBulkPublish={() =>
          void ws.mutations
            .bulkPublishDefinitions([...ws.selectedIds])
            .then(() => ws.setSelectedIds(new Set()))
        }
        onBulkRetract={() =>
          void ws.mutations
            .bulkRetractDefinitions([...ws.selectedIds])
            .then(() => ws.setSelectedIds(new Set()))
        }
        onBulkDelete={() => ws.setBulkDeleteOpen(true)}
      />
      <DefinitionsMainBody
        isMobile={isMobile}
        isLoading={ws.listQuery.isLoading}
        isError={ws.listQuery.isError}
        items={items}
        selectedIds={ws.selectedIds}
        onRetry={() => void ws.listQuery.refetch()}
        onOpenCreate={() => ws.setCreateOpen(true)}
        onToggleSelect={(id) => ws.setSelectedIds((p) => toggleSetMember(p, id))}
        onToggleSelectAll={() => ws.setSelectedIds((p) => toggleAllDefinitions(items, p))}
        onPreviewRow={ws.setPreviewItem}
        onOpenStudio={openStudio}
        onClone={ws.setCloneTarget}
        onRunTest={ws.setRunTarget}
        onPublish={(id) => void ws.mutations.publishDefinition(id)}
        onRetract={(id) => void ws.mutations.retractDefinition(id)}
        onExport={handleExport}
        onDelete={ws.setDeleteTarget}
      />
      <WorkflowPaginationBar
        page={ws.filters.page}
        pageSize={ws.filters.pageSize}
        totalCount={ws.listQuery.paged.totalCount}
        onPageChange={(page) => ws.setFilters((p) => ({ ...p, page }))}
      />
      <DefinitionsWorkspaceOverlays
        ws={ws}
        openStudio={openStudio}
        navigateToRunning={(newId) =>
          void navigate({
            to: newId ? `/workflows/running/${newId}` : "/workflows/running",
          })
        }
        onExport={handleExport}
      />
    </div>
  )
}
