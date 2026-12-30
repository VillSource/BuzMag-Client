import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArrowLeftRightIcon, PlusIcon } from "lucide-react"
import type { UomConversionDto } from "@/api/generated/types/UomConversionDto"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { UomConversionFormModal } from "@/components/admin-console/master-data/uom/uom-conversion-form-modal"
import {
  UomConversionDetailPanel,
  UomConversionsMobileList,
  UomConversionsTable,
} from "@/components/admin-console/master-data/uom/uom-conversions-views"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useUomConversionMutations, useUomConversionsQuery } from "@/hooks/use-master-data-uom"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function UomConversionsToolbar({
  fromUom,
  toUom,
  status,
  onFrom,
  onTo,
  onStatus,
  onAdd,
}: Readonly<{
  fromUom: string | null
  toUom: string | null
  status: string
  onFrom: (v: string | null) => void
  onTo: (v: string | null) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <MasterDataLookupSelect
        lookupKey="unitsOfMeasure"
        value={fromUom}
        onChange={onFrom}
        placeholder={_adminOrgT("adminConsole.text.kefc8a0fd3d", { defaultValue: "From UoM" })}
        title={_adminOrgT("adminConsole.text.k87aaecb30a", { defaultValue: "Filter by From UoM" })}
        className="w-40"
      />
      <MasterDataLookupSelect
        lookupKey="unitsOfMeasure"
        value={toUom}
        onChange={onTo}
        placeholder={_adminOrgT("adminConsole.text.ked8db6d6e6", { defaultValue: "To UoM" })}
        title={_adminOrgT("adminConsole.text.ke37fdb3cb0", { defaultValue: "Filter by To UoM" })}
        className="w-40"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k898c4e6621", { defaultValue: "Add Conversion" })}
      </Button>
    </div>
  )
}

function useUomConversionsTabState() {
  const [page, setPage] = React.useState(1)
  const [fromUom, setFromUom] = React.useState<string | null>(null)
  const [toUom, setToUom] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<UomConversionDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<UomConversionDto | null>(null)
  const [deleting, setDeleting] = React.useState<UomConversionDto | null>(null)

  const query = useUomConversionsQuery({
    pageNumber: page,
    fromUomCode: fromUom,
    toUomCode: toUom,
    isActive: parseActiveFilter(status),
  })
  const mutations = useUomConversionMutations()

  const handleToggleActive = (item: UomConversionDto) => {
    const target = item.isActive ? mutations.deactivate : mutations.activate
    target.mutate(
      { path: { refId: item.refId } },
      {
        onSuccess: () =>
          setSelected((prev) =>
            prev?.refId === item.refId ? { ...prev, isActive: !item.isActive } : prev
          ),
      }
    )
  }

  const handleDeleteConfirm = () => {
    if (!deleting) {
      return
    }
    mutations.remove.mutate(
      { path: { refId: deleting.refId } },
      {
        onSuccess: () => {
          setDeleting(null)
          setSelected(null)
        },
      }
    )
  }

  return {
    setPage,
    fromUom,
    setFromUom,
    toUom,
    setToUom,
    status,
    setStatus,
    selected,
    setSelected,
    formOpen,
    setFormOpen,
    editing,
    setEditing,
    deleting,
    setDeleting,
    query,
    mutations,
    handleToggleActive,
    handleDeleteConfirm,
  }
}

export function UomConversionsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const state = useUomConversionsTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <UomConversionsToolbar
        fromUom={state.fromUom}
        toUom={state.toUom}
        status={state.status}
        onFrom={(v) => {
          state.setFromUom(v)
          state.setPage(1)
        }}
        onTo={(v) => {
          state.setToUom(v)
          state.setPage(1)
        }}
        onStatus={(v) => {
          state.setStatus(v)
          state.setPage(1)
        }}
        onAdd={() => {
          state.setEditing(null)
          state.setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={state.query.isLoading}
        isError={state.query.isError}
        isEmpty={state.query.items.length === 0}
        errorTitle={_adminOrgT("adminUi.masterData.uom.conversions.errors.loadTitle")}
        errorDescription={_adminOrgT("adminUi.masterData.uom.conversions.errors.loadDescription")}
        onRetry={() => void state.query.refetch()}
        emptyIcon={<ArrowLeftRightIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k22c5ce4dfe", {
          defaultValue: "No conversions found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k06f1cad8f2", {
          defaultValue: "Create a conversion rule between units of measure.",
        })}
        mobileContent={
          <UomConversionsMobileList items={state.query.items} onSelect={state.setSelected} />
        }
        desktopContent={
          <UomConversionsTable items={state.query.items} onSelect={state.setSelected} />
        }
      />
      <AdminPagination
        pageNumber={state.query.meta.pageNumber}
        totalPages={state.query.meta.totalPages}
        totalCount={state.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.uom.conversions.paginationLabel")}
        hasPrevious={state.query.meta.hasPrevious}
        hasNext={state.query.meta.hasNext}
        onPageChange={state.setPage}
      />
      <UomConversionDetailPanel
        selected={state.selected}
        onClose={() => state.setSelected(null)}
        onEdit={(item) => {
          state.setEditing(item)
          state.setFormOpen(true)
        }}
        onToggleActive={state.handleToggleActive}
        onDelete={state.setDeleting}
      />
      <UomConversionFormModal
        open={state.formOpen}
        editing={state.editing}
        onOpenChange={state.setFormOpen}
      />
      <AdminDeleteDialog
        open={Boolean(state.deleting)}
        title={_adminOrgT("adminConsole.text.k1d71f07481", {
          defaultValue: "Delete UoM conversion?",
        })}
        targetName={
          state.deleting ? `${state.deleting.fromUomCode} → ${state.deleting.toUomCode}` : ""
        }
        description="will be permanently deleted."
        isPending={state.mutations.remove.isPending}
        onOpenChange={(o) => {
          if (!o) {
            state.setDeleting(null)
          }
        }}
        onConfirm={state.handleDeleteConfirm}
      />
    </div>
  )
}
