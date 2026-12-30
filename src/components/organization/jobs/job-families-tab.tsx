import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kea6e5b5857", {
          defaultValue: "Could not load job families",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<LayersIcon />}
        title={_adminOrgT("organization.text.k900c8e3a0d", { defaultValue: "No job families yet" })}
        description={_adminOrgT("organization.text.ka6f59197e8", {
          defaultValue: "Create job families (Engineering, Finance, Sales) to classify jobs.",
        })}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {_adminOrgT("organization.text.k5d56f9c01a", { defaultValue: "Add family" })}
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

function JobFamiliesOverlays({
  inspectRefId,
  detail,
  formOpen,
  editing,
  deleteTarget,
  mutations,
  onCloseInspect,
  onOpenFullPage,
  onFormOpenChange,
  onCloseDelete,
  onConfirmDelete,
}: Readonly<{
  inspectRefId: string | null
  detail: ReturnType<typeof useOrgJobFamilyDetailQuery>["data"]
  formOpen: boolean
  editing: JobFamilySummaryResponse | null
  deleteTarget: JobFamilySummaryResponse | null
  mutations: ReturnType<typeof useOrgJobFamilyMutations>
  onCloseInspect: () => void
  onOpenFullPage: (refId: string) => void
  onFormOpenChange: (open: boolean) => void
  onCloseDelete: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <JobFamilyInspectPanel
        inspectRefId={inspectRefId}
        detail={detail}
        onClose={onCloseInspect}
        onOpenFullPage={onOpenFullPage}
      />
      <JobFamilyFormModal
        open={formOpen}
        item={editing}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={onFormOpenChange}
        onCreate={mutations.createFamily}
        onUpdate={mutations.updateFamily}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("organization.text.kebed7a8c71", { defaultValue: "Delete job family?" })}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => !o && onCloseDelete()}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}

export function JobFamiliesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<JobFamilySummaryResponse | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<JobFamilySummaryResponse | null>(null)

  const listQuery = useOrgJobFamiliesQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
  })
  const detailQuery = useOrgJobFamilyDetailQuery(inspectRefId)
  const mutations = useOrgJobFamilyMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/organization/job-families/$refId", params: { refId } })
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
        placeholder={_adminOrgT("organization.text.ke7bf598855", {
          defaultValue: "Search job families...",
        })}
        addLabel={_adminOrgT("orgUi.jobFamilies.actions.add")}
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
          onToggleActive={(i) =>
            i.isActive
              ? void mutations.deactivateFamily(i.refId)
              : void mutations.activateFamily(i.refId)
          }
          onDelete={setDeleteTarget}
        />
      </div>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={_adminOrgT("orgUi.jobFamilies.pagination.itemLabel")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={(pageNumber) => setFilters((p) => ({ ...p, pageNumber }))}
      />
      <JobFamiliesOverlays
        inspectRefId={inspectRefId}
        detail={detailQuery.data}
        formOpen={formOpen}
        editing={editing}
        deleteTarget={deleteTarget}
        mutations={mutations}
        onCloseInspect={() => setInspectRefId(null)}
        onOpenFullPage={openFullPage}
        onFormOpenChange={setFormOpen}
        onCloseDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
