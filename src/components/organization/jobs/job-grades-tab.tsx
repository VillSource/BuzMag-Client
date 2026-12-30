import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { LayersIcon, PlusIcon } from "lucide-react"
import type { JobGradeSummaryResponse } from "@/api/generated/types/JobGradeSummaryResponse"
import { JobGradeFormModal } from "@/components/organization/jobs/job-grade-form-modal"
import { JobGradesTable } from "@/components/organization/jobs/job-grades-table"
import { JobGradeInspectPanel } from "@/components/organization/jobs/job-inspect-panels"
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
  useOrgJobGradeDetailQuery,
  useOrgJobGradeMutations,
  useOrgJobGradesQuery,
  type JobCatalogFilters,
} from "@/hooks/use-org-job-catalogs"

const INITIAL_FILTERS: JobCatalogFilters = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  statusFilter: "all",
}

function JobGradesBody({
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
  items: JobGradeSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: JobGradeSummaryResponse) => void
  onDelete: (item: JobGradeSummaryResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kbb4f8f3ef0", {
          defaultValue: "Could not load job grades",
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
        title={_adminOrgT("organization.text.k2d813b0711", { defaultValue: "No job grades yet" })}
        description={_adminOrgT("organization.text.kb63ef7a227", {
          defaultValue: "Define seniority grades and authority rank order.",
        })}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {_adminOrgT("organization.text.k1d5a89c343", { defaultValue: "Add grade" })}
          </Button>
        }
      />
    )
  }
  return (
    <JobGradesTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}

function JobGradesOverlays({
  inspectRefId,
  detail,
  createOpen,
  editItem,
  deleteTarget,
  mutations,
  onCloseInspect,
  onOpenFullPage,
  onCloseForm,
  onClearDeleteTarget,
  onConfirmDelete,
}: Readonly<{
  inspectRefId: string | null
  detail: ReturnType<typeof useOrgJobGradeDetailQuery>["data"]
  createOpen: boolean
  editItem: ReturnType<typeof useOrgJobGradeDetailQuery>["data"] | null
  deleteTarget: JobGradeSummaryResponse | null
  mutations: ReturnType<typeof useOrgJobGradeMutations>
  onCloseInspect: () => void
  onOpenFullPage: (refId: string) => void
  onCloseForm: () => void
  onClearDeleteTarget: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <JobGradeInspectPanel
        inspectRefId={inspectRefId}
        detail={detail}
        onClose={onCloseInspect}
        onOpenFullPage={onOpenFullPage}
      />
      <JobGradeFormModal
        open={createOpen || Boolean(editItem)}
        item={editItem ?? null}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={(o) => !o && onCloseForm()}
        onCreate={mutations.createGrade}
        onUpdate={mutations.updateGrade}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("organization.text.ka1bc8f5b70", { defaultValue: "Delete job grade?" })}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => !o && onClearDeleteTarget()}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}

export function JobGradesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [editRefId, setEditRefId] = React.useState<string | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<JobGradeSummaryResponse | null>(null)

  const listQuery = useOrgJobGradesQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
  })
  const detailQuery = useOrgJobGradeDetailQuery(editRefId ?? inspectRefId)
  const mutations = useOrgJobGradeMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({
      to: "/organization/job-grades/$refId",
      params: { refId },
    })
  }
  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return
    }
    try {
      await mutations.deleteGrade(deleteTarget.refId)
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
  const paged = listQuery.paged

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <JobCatalogToolbar
        placeholder={_adminOrgT("organization.text.kd4f353792b", {
          defaultValue: "Search job grades...",
        })}
        addLabel={_adminOrgT("orgUi.jobGrades.actions.add")}
        filters={filters}
        onPatch={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onOpenCreate={() => setCreateOpen(true)}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <JobGradesBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={paged.items}
          onRetry={() => void listQuery.refetch()}
          onCreate={() => setCreateOpen(true)}
          onInspect={setInspectRefId}
          onOpenFullPage={openFullPage}
          onEdit={setEditRefId}
          onToggleActive={(i) => {
            if (i.isActive) {
              void mutations.deactivateGrade(i.refId)
            } else {
              void mutations.activateGrade(i.refId)
            }
          }}
          onDelete={setDeleteTarget}
        />
      </div>
      <OrgPagination
        pageNumber={paged.pageNumber}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        itemLabel={_adminOrgT("orgUi.jobGrades.pagination.itemLabel")}
        hasPrevious={paged.hasPrevious}
        hasNext={paged.hasNext}
        onPageChange={(pageNumber) => setFilters((p) => ({ ...p, pageNumber }))}
      />
      <JobGradesOverlays
        inspectRefId={inspectRefId}
        detail={detailQuery.data}
        createOpen={createOpen}
        editItem={editItem}
        deleteTarget={deleteTarget}
        mutations={mutations}
        onCloseInspect={() => setInspectRefId(null)}
        onOpenFullPage={openFullPage}
        onCloseForm={closeForm}
        onClearDeleteTarget={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleConfirmDelete()}
      />
    </div>
  )
}
