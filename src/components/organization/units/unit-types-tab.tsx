import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { OrganizationUnitTypeSummaryResponse } from "@/api/generated/types/OrganizationUnitTypeSummaryResponse"
import {
  OrgDeleteDialog,
  OrgPagination,
} from "@/components/organization/shared/org-list-primitives"
import { UnitTypeFormModal } from "@/components/organization/units/unit-type-form-modal"
import {
  UnitTypeInspectPanel,
  UnitTypesBody,
  UnitTypesToolbar,
} from "@/components/organization/units/unit-types-parts"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useOrgUnitTypeDetailQuery,
  useOrgUnitTypeMutations,
  useOrgUnitTypesQuery,
  type UnitTypeFilters,
} from "@/hooks/use-org-unit-types"

const INITIAL_FILTERS: UnitTypeFilters = {
  pageNumber: 1,
  pageSize: 10,
  keyword: "",
  statusFilter: "all",
}

function UnitTypesOverlays({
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
  detail: ReturnType<typeof useOrgUnitTypeDetailQuery>["data"]
  formOpen: boolean
  editing: OrganizationUnitTypeSummaryResponse | null
  deleteTarget: OrganizationUnitTypeSummaryResponse | null
  mutations: ReturnType<typeof useOrgUnitTypeMutations>
  onCloseInspect: () => void
  onOpenFullPage: (refId: string) => void
  onFormOpenChange: (open: boolean) => void
  onCloseDelete: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <UnitTypeInspectPanel
        inspectRefId={inspectRefId}
        detail={detail}
        onClose={onCloseInspect}
        onOpenFullPage={onOpenFullPage}
      />
      <UnitTypeFormModal
        open={formOpen}
        item={editing}
        isPending={mutations.isCreating || mutations.isUpdating}
        onOpenChange={onFormOpenChange}
        onCreate={mutations.createUnitType}
        onUpdate={mutations.updateUnitType}
      />
      <OrgDeleteDialog
        open={Boolean(deleteTarget)}
        title={_adminOrgT("organization.text.kf99581b5da", { defaultValue: "Delete unit type?" })}
        targetName={deleteTarget ? `${deleteTarget.code} — ${deleteTarget.name}` : ""}
        description="will be removed if no active units depend on it."
        isPending={mutations.isDeleting}
        onOpenChange={(o) => !o && onCloseDelete()}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}

export function UnitTypesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const [filters, setFilters] = React.useState(INITIAL_FILTERS)
  const [inspectRefId, setInspectRefId] = React.useState<string | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<OrganizationUnitTypeSummaryResponse | null>(null)
  const [deleteTarget, setDeleteTarget] =
    React.useState<OrganizationUnitTypeSummaryResponse | null>(null)

  const listQuery = useOrgUnitTypesQuery({
    ...filters,
    keyword: useDebouncedValue(filters.keyword, 250),
  })
  const detailQuery = useOrgUnitTypeDetailQuery(inspectRefId)
  const mutations = useOrgUnitTypeMutations()

  const openFullPage = (refId: string) => {
    setInspectRefId(null)
    void navigate({ to: "/organization/unit-types/$refId", params: { refId } })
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
      await mutations.deleteUnitType(deleteTarget.refId)
      setDeleteTarget(null)
      if (inspectRefId === deleteTarget.refId) {
        setInspectRefId(null)
      }
    } catch {
      // Handled by toast.
    }
  }
  const openEdit = (item: OrganizationUnitTypeSummaryResponse) => {
    setEditing(item)
    setFormOpen(true)
  }
  const toggleActive = (item: OrganizationUnitTypeSummaryResponse) => {
    if (item.isActive) {
      void mutations.deactivateUnitType(item.refId)
    } else {
      void mutations.activateUnitType(item.refId)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <UnitTypesToolbar
        filters={filters}
        onPatch={(patch) => setFilters((p) => ({ ...p, ...patch }))}
        onOpenCreate={openCreate}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <UnitTypesBody
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          items={listQuery.paged.items}
          onRetry={() => void listQuery.refetch()}
          onCreate={openCreate}
          onInspect={setInspectRefId}
          onOpenFullPage={openFullPage}
          onEdit={openEdit}
          onToggleActive={toggleActive}
          onDelete={setDeleteTarget}
        />
      </div>
      <OrgPagination
        pageNumber={listQuery.paged.pageNumber}
        totalPages={listQuery.paged.totalPages}
        totalCount={listQuery.paged.totalCount}
        itemLabel={_adminOrgT("orgUi.unitTypes.pagination.itemLabel")}
        hasPrevious={listQuery.paged.hasPrevious}
        hasNext={listQuery.paged.hasNext}
        onPageChange={(pageNumber) => setFilters((p) => ({ ...p, pageNumber }))}
      />
      <UnitTypesOverlays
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
