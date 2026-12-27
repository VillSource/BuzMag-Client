import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { LayersIcon, PlusIcon } from "lucide-react"
import type { JobFamilySummaryResponse } from "@/api/generated/types/JobFamilySummaryResponse"
import { JobFamiliesTable } from "@/components/organization/jobs/job-families-table"
import { JobFamilyFormModal } from "@/components/organization/jobs/job-family-form-modal"
import { JobFamilyInspectPanel } from "@/components/organization/jobs/job-inspect-panels"
import { JobCatalogToolbar } from "@/components/organization/jobs/job-tabs-toolbars"
import {
  OrgDeleteDialog,
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
  OrgPagination,
} from "@/components/organization/shared/org-list-primitives"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useOrgJobFamiliesQuery,
  useOrgJobFamilyDetailQuery,
  useOrgJobFamilyMutations,
  type JobCatalogFilters,
} from "@/hooks/use-org-job-catalogs"

const INITIAL_FILTERS: JobCatalogFilters = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  statusFilter: "all",
}

function JobFamiliesBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: JobFamilySummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (item: JobFamilySummaryResponse) => void
  onToggleActive: (item: JobFamilySummaryResponse) => void
  onDelete: (item: JobFamilySummaryResponse) => void
}>) {
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title="Could not load job families"
        description="Check your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<LayersIcon />}
        title="No job families yet"
        description="Create job families (Engineering, Finance, Sales) to classify jobs."
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            Add family
          </Button>
        }
      />
    )
  }
  return (
    <JobFamiliesTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}

export function JobFamiliesTab() {
  const navigate = useNavigate()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] =
    React.useState<JobFamilySummaryResponse | null>(null)
  const [deleteTarget, setDeleteTarget] =
    React.useState<JobFamilySummaryResponse | null>(null)

  const listQuery = useOrgJobFamiliesQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
  })
  const detailQuery = useOrgJobFamilyDetailQuery(inspectRefId)
  const mutations = useOrgJobFamilyMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({
      to: "/organization/job-families/$refId",
      params: { refId },
    })
  }
  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deleteFamily(deleteTarget.refId)
      setDeleteTarget(null)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }

  const openEdit = (item: JobFamilySummaryResponse) => {
    setEditing(item)
    setFormOpen(true)
  }
  const paged = listQuery.paged

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <JobCatalogToolbar
        placeholder="Search job families..."
        addLabel="Add family"
        filters={filters}
        onPatch={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onOpenCreate={openCreate}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <JobFamiliesBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={paged.items}
          onRetry={() => void listQuery.refetch()}
          onCreate={openCreate}
          onInspect={setInspectRefId}
          onOpenFullPage={openFullPage}
          onEdit={openEdit}
          onToggleActive={(i) => { if (i.isActive) { void mutations.deactivateFamily(i.refId) } else { void mutations.activateFamily(i.refId) } }}
          onDelete={setDeleteTarget}
        />
      </div>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel="job families"
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={(pageNumber) => setFilters((p) => ({ ...p, pageNumber }))}
      />
      <JobFamilyInspectPanel inspectRefId={inspectRefId} detail={detailQuery.data} onClose={() => setInspectRefId(null)} onOpenFullPage={openFullPage} />
      <JobFamilyFormModal open={formOpen} item={editing} isPending={mutations.isCreating || mutations.isUpdating} onOpenChange={setFormOpen} onCreate={mutations.createFamily} onUpdate={mutations.updateFamily} />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete job family?"
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}
