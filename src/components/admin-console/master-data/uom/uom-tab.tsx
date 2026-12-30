import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, RulerIcon } from "lucide-react"
import type { UnitOfMeasureDto } from "@/api/generated/types/UnitOfMeasureDto"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { UomFormModal } from "@/components/admin-console/master-data/uom/uom-form-modal"
import {
  UomDetailPanel,
  UomMobileList,
  UomTable,
} from "@/components/admin-console/master-data/uom/uom-views"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useUnitOfMeasureMutations, useUnitsOfMeasureQuery } from "@/hooks/use-master-data-uom"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function UomToolbar({
  search,
  dimension,
  status,
  onSearch,
  onDimension,
  onStatus,
  onAdd,
}: Readonly<{
  search: string
  dimension: string | null
  status: string
  onSearch: (v: string) => void
  onDimension: (v: string | null) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.k84bac047c2", {
          defaultValue: "Search units of measure…",
        })}
        onChange={onSearch}
      />
      <MasterDataEnumSelect
        enumKey="uomDimensions"
        value={dimension}
        onChange={onDimension}
        placeholder={_adminOrgT("adminConsole.text.kd9a65ba6b9", {
          defaultValue: "All dimensions",
        })}
        title={_adminOrgT("adminConsole.text.ke1ffeafd08", { defaultValue: "Filter by Dimension" })}
        className="w-44"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k69cde8efaa", { defaultValue: "Add UoM" })}
      </Button>
    </div>
  )
}

function useUomTabState() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [dimension, setDimension] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<UnitOfMeasureDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<UnitOfMeasureDto | null>(null)
  const [deleting, setDeleting] = React.useState<UnitOfMeasureDto | null>(null)

  const keyword = useDebouncedValue(search, 250)
  const query = useUnitsOfMeasureQuery({
    pageNumber: page,
    keyword,
    dimension,
    isActive: parseActiveFilter(status),
  })
  const mutations = useUnitOfMeasureMutations()

  const handleToggleActive = (item: UnitOfMeasureDto) => {
    const target = item.isActive ? mutations.deactivate : mutations.activate
    target.mutate(
      { path: { code: item.code } },
      {
        onSuccess: () =>
          setSelected((prev) =>
            prev?.code === item.code ? { ...prev, isActive: !item.isActive } : prev
          ),
      }
    )
  }

  const handleDeleteConfirm = () => {
    if (!deleting) {
      return
    }
    mutations.remove.mutate(
      { path: { code: deleting.code } },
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
    search,
    setSearch,
    dimension,
    setDimension,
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

export function UomTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const state = useUomTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <UomToolbar
        search={state.search}
        dimension={state.dimension}
        status={state.status}
        onSearch={(v) => {
          state.setSearch(v)
          state.setPage(1)
        }}
        onDimension={(v) => {
          state.setDimension(v)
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
        errorTitle={_adminOrgT("adminUi.masterData.uom.errors.loadTitle")}
        errorDescription={_adminOrgT("adminUi.masterData.uom.errors.loadDescription")}
        onRetry={() => void state.query.refetch()}
        emptyIcon={<RulerIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k3b0038ff4b", {
          defaultValue: "No units of measure found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k56ac4ce94b", {
          defaultValue: "Create a unit of measure or seed defaults.",
        })}
        mobileContent={<UomMobileList items={state.query.items} onSelect={state.setSelected} />}
        desktopContent={<UomTable items={state.query.items} onSelect={state.setSelected} />}
      />
      <AdminPagination
        pageNumber={state.query.meta.pageNumber}
        totalPages={state.query.meta.totalPages}
        totalCount={state.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.uom.paginationLabel")}
        hasPrevious={state.query.meta.hasPrevious}
        hasNext={state.query.meta.hasNext}
        onPageChange={state.setPage}
      />
      <UomDetailPanel
        selected={state.selected}
        onClose={() => state.setSelected(null)}
        onEdit={(item) => {
          state.setEditing(item)
          state.setFormOpen(true)
        }}
        onToggleActive={state.handleToggleActive}
        onDelete={state.setDeleting}
      />
      <UomFormModal
        open={state.formOpen}
        editing={state.editing}
        onOpenChange={state.setFormOpen}
      />
      <AdminDeleteDialog
        open={Boolean(state.deleting)}
        title={_adminOrgT("adminConsole.text.ka6d75f031f", {
          defaultValue: "Delete unit of measure?",
        })}
        targetName={state.deleting ? `${state.deleting.code} (${state.deleting.name})` : ""}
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
