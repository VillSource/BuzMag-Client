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

export function UomConversionsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <UomConversionsToolbar
        fromUom={fromUom}
        toUom={toUom}
        status={status}
        onFrom={(v) => {
          setFromUom(v)
          setPage(1)
        }}
        onTo={(v) => {
          setToUom(v)
          setPage(1)
        }}
        onStatus={(v) => {
          setStatus(v)
          setPage(1)
        }}
        onAdd={() => {
          setEditing(null)
          setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={query.items.length === 0}
        errorTitle="Failed to load UoM conversions"
        errorDescription="Could not fetch conversion rules."
        onRetry={() => void query.refetch()}
        emptyIcon={<ArrowLeftRightIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k22c5ce4dfe", {
          defaultValue: "No conversions found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k06f1cad8f2", {
          defaultValue: "Create a conversion rule between units of measure.",
        })}
        mobileContent={<UomConversionsMobileList items={query.items} onSelect={setSelected} />}
        desktopContent={<UomConversionsTable items={query.items} onSelect={setSelected} />}
      />
      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="conversions"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <UomConversionDetailPanel
        selected={selected}
        onClose={() => setSelected(null)}
        onEdit={(item) => {
          setEditing(item)
          setFormOpen(true)
        }}
        onToggleActive={handleToggleActive}
        onDelete={setDeleting}
      />
      <UomConversionFormModal open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <AdminDeleteDialog
        open={Boolean(deleting)}
        title={_adminOrgT("adminConsole.text.k1d71f07481", {
          defaultValue: "Delete UoM conversion?",
        })}
        targetName={deleting ? `${deleting.fromUomCode} → ${deleting.toUomCode}` : ""}
        description="will be permanently deleted."
        isPending={mutations.remove.isPending}
        onOpenChange={(o) => {
          if (!o) {
            setDeleting(null)
          }
        }}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
