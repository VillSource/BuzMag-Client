import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { BriefcaseIcon, PlusIcon } from "lucide-react"
import type { JobSummaryResponse } from "@/api/generated/types/JobSummaryResponse"
import { JobFormModal } from "@/components/organization/jobs/job-form-modal"
import { JobInspectPanel } from "@/components/organization/jobs/job-inspect-panels"
import { JobsToolbar } from "@/components/organization/jobs/job-tabs-toolbars"
import { JobsTable } from "@/components/organization/jobs/jobs-table"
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
  useOrgJobDetailQuery,
  useOrgJobMutations,
  useOrgJobsQuery,
  type JobFilters,
} from "@/hooks/use-org-jobs"

const INITIAL_FILTERS: JobFilters = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  familyRefId: "all",
  jobGradeRefId: "all",
  statusFilter: "all",
}

function JobsBody({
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
  items: JobSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: JobSummaryResponse) => void
  onDelete: (item: JobSummaryResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kd4a67ceaff", { defaultValue: "Could not load jobs" })}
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
        icon={<BriefcaseIcon />}
        title={_adminOrgT("organization.text.k3378876f7b", { defaultValue: "No jobs found" })}
        description={_adminOrgT("organization.text.k050b17ee0d", {
          defaultValue: "Create standardized job templates to assign to positions.",
        })}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {_adminOrgT("organization.text.k935b63997f", { defaultValue: "Add job" })}
          </Button>
        }
      />
    )
  }
  return (
    <JobsTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}

export function JobsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [editRefId, setEditRefId] = React.useState<string | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<JobSummaryResponse | null>(null)

  const listQuery = useOrgJobsQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
  })
  const detailQuery = useOrgJobDetailQuery(editRefId ?? inspectRefId)
  const mutations = useOrgJobMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/organization/jobs/$refId", params: { refId } })
  }
  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deleteJob(deleteTarget.refId)
      setDeleteTarget(null)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }
  const editItem = editRefId ? (detailQuery.data ?? null) : null
  const closeForm = () => {
    setCreateOpen(false)
    setEditRefId(null)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <JobsToolbar
        filters={filters}
        onPatch={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onOpenCreate={() => setCreateOpen(true)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <JobsBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={listQuery.paged.items}
          onRetry={() => void listQuery.refetch()}
          onCreate={() => setCreateOpen(true)}
          onInspect={setInspectRefId}
          onOpenFullPage={openFullPage}
          onEdit={setEditRefId}
          onToggleActive={(item) => {
            if (item.isActive) {
              void mutations.deactivateJob(item.refId)
            } else {
              void mutations.activateJob(item.refId)
            }
          }}
          onDelete={setDeleteTarget}
        />
      </div>
      <OrgPagination
        pageNumber={listQuery.paged.pageNumber}
        totalPages={listQuery.paged.totalPages}
        totalCount={listQuery.paged.totalCount}
        itemLabel={_adminOrgT("orgUi.jobs.pagination.itemLabel")}
        hasPrevious={listQuery.paged.hasPrevious}
        hasNext={listQuery.paged.hasNext}
        onPageChange={(pageNumber) => setFilters((p) => ({ ...p, pageNumber }))}
      />
      <JobInspectPanel
        inspectRefId={inspectRefId}
        detail={detailQuery.data}
        onClose={() => setInspectRefId(null)}
        onOpenFullPage={openFullPage}
      />
      <JobFormModal
        open={createOpen || Boolean(editItem)}
        item={editItem}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={(o) => !o && closeForm()}
        onCreate={mutations.createJob}
        onUpdate={mutations.updateJob}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("organization.text.k72591db2be", { defaultValue: "Delete job?" })}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}
