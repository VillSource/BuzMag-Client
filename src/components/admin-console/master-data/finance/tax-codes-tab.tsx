import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PercentIcon, PlusIcon } from "lucide-react"
import type { TaxCodeDto } from "@/api/generated/types/TaxCodeDto"
import { TaxCodeFormModal } from "@/components/admin-console/master-data/finance/tax-code-form-modal"
import {
  TaxCodeDetailPanel,
  TaxCodesMobileList,
  TaxCodesTable,
} from "@/components/admin-console/master-data/finance/tax-codes-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useTaxCodeMutations, useTaxCodesQuery } from "@/hooks/use-master-data-finance"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function TaxCodesToolbar({
  search,
  taxType,
  status,
  onSearch,
  onTaxType,
  onStatus,
  onAdd,
}: Readonly<{
  search: string
  taxType: string | null
  status: string
  onSearch: (v: string) => void
  onTaxType: (v: string | null) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.k3abe82b8d5", {
          defaultValue: "Search tax codes…",
        })}
        onChange={onSearch}
      />
      <MasterDataEnumSelect
        enumKey="taxTypes"
        value={taxType}
        onChange={onTaxType}
        placeholder={_adminOrgT("adminConsole.text.k9d086f65d8", { defaultValue: "All tax types" })}
        title={_adminOrgT("adminConsole.text.k449f7f4b94", { defaultValue: "Filter by Tax Type" })}
        className="w-40"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k213d7b8401", { defaultValue: "Add Tax Code" })}
      </Button>
    </div>
  )
}

function useTaxCodesTabState() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [taxType, setTaxType] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<TaxCodeDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<TaxCodeDto | null>(null)
  const [deleting, setDeleting] = React.useState<TaxCodeDto | null>(null)

  const keyword = useDebouncedValue(search, 250)
  const query = useTaxCodesQuery({
    pageNumber: page,
    keyword,
    taxType,
    isActive: parseActiveFilter(status),
  })
  const mutations = useTaxCodeMutations()

  const handleToggleActive = (item: TaxCodeDto) => {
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

  const handleSetDefault = (item: TaxCodeDto) =>
    mutations.setDefault.mutate(
      { path: { code: item.code } },
      { onSuccess: () => setSelected({ ...item, isDefault: true }) }
    )

  return {
    setPage,
    search,
    setSearch,
    taxType,
    setTaxType,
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
    handleSetDefault,
  }
}

export function TaxCodesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const state = useTaxCodesTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TaxCodesToolbar
        search={state.search}
        taxType={state.taxType}
        status={state.status}
        onSearch={(v) => {
          state.setSearch(v)
          state.setPage(1)
        }}
        onTaxType={(v) => {
          state.setTaxType(v)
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
        errorTitle={_adminOrgT("adminUi.masterData.finance.taxCodes.errors.loadTitle")}
        errorDescription={_adminOrgT("adminUi.masterData.finance.taxCodes.errors.loadDescription")}
        onRetry={() => void state.query.refetch()}
        emptyIcon={<PercentIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.k812c539f24", {
          defaultValue: "No tax codes found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k6e9a519bc0", {
          defaultValue: "Create a tax code or seed defaults.",
        })}
        mobileContent={
          <TaxCodesMobileList items={state.query.items} onSelect={state.setSelected} />
        }
        desktopContent={<TaxCodesTable items={state.query.items} onSelect={state.setSelected} />}
      />
      <AdminPagination
        pageNumber={state.query.meta.pageNumber}
        totalPages={state.query.meta.totalPages}
        totalCount={state.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.finance.taxCodes.paginationLabel")}
        hasPrevious={state.query.meta.hasPrevious}
        hasNext={state.query.meta.hasNext}
        onPageChange={state.setPage}
      />
      <TaxCodeDetailPanel
        selected={state.selected}
        isSettingDefault={state.mutations.setDefault.isPending}
        onClose={() => state.setSelected(null)}
        onSetDefault={state.handleSetDefault}
        onEdit={(item) => {
          state.setEditing(item)
          state.setFormOpen(true)
        }}
        onToggleActive={state.handleToggleActive}
        onDelete={state.setDeleting}
      />
      <TaxCodeFormModal
        open={state.formOpen}
        editing={state.editing}
        onOpenChange={state.setFormOpen}
      />
      <AdminDeleteDialog
        open={Boolean(state.deleting)}
        title={_adminOrgT("adminConsole.text.k9e709dbe18", { defaultValue: "Delete tax code?" })}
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
