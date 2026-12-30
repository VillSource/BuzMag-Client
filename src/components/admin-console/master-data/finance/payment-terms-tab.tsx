import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CalendarClockIcon, PlusIcon } from "lucide-react"
import type { PaymentTermDto } from "@/api/generated/types/PaymentTermDto"
import { PaymentTermFormModal } from "@/components/admin-console/master-data/finance/payment-term-form-modal"
import {
  PaymentTermDetailPanel,
  PaymentTermsMobileList,
  PaymentTermsTable,
} from "@/components/admin-console/master-data/finance/payment-terms-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePaymentTermMutations, usePaymentTermsQuery } from "@/hooks/use-master-data-finance"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function PaymentTermsToolbar({
  search,
  status,
  onSearch,
  onStatus,
  onAdd,
}: Readonly<{
  search: string
  status: string
  onSearch: (v: string) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.k1a64a686c6", {
          defaultValue: "Search payment terms…",
        })}
        onChange={onSearch}
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k998d7554d4", { defaultValue: "Add Payment Term" })}
      </Button>
    </div>
  )
}

function usePaymentTermsTabState() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<PaymentTermDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<PaymentTermDto | null>(null)
  const [deleting, setDeleting] = React.useState<PaymentTermDto | null>(null)

  const keyword = useDebouncedValue(search, 250)
  const query = usePaymentTermsQuery({
    pageNumber: page,
    keyword,
    isActive: parseActiveFilter(status),
  })
  const mutations = usePaymentTermMutations()

  const handleToggleActive = (item: PaymentTermDto) => {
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

  const handleSetDefault = (item: PaymentTermDto) =>
    mutations.setDefault.mutate(
      { path: { code: item.code } },
      { onSuccess: () => setSelected({ ...item, isDefault: true }) }
    )

  return {
    setPage,
    search,
    setSearch,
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

export function PaymentTermsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const state = usePaymentTermsTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaymentTermsToolbar
        search={state.search}
        status={state.status}
        onSearch={(v) => {
          state.setSearch(v)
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
        errorTitle={_adminOrgT("adminUi.masterData.finance.paymentTerms.errors.loadTitle")}
        errorDescription={_adminOrgT(
          "adminUi.masterData.finance.paymentTerms.errors.loadDescription"
        )}
        onRetry={() => void state.query.refetch()}
        emptyIcon={<CalendarClockIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kc2efcc78fd", {
          defaultValue: "No payment terms found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k11319b3752", {
          defaultValue: "Create a payment term or seed defaults.",
        })}
        mobileContent={
          <PaymentTermsMobileList items={state.query.items} onSelect={state.setSelected} />
        }
        desktopContent={
          <PaymentTermsTable items={state.query.items} onSelect={state.setSelected} />
        }
      />
      <AdminPagination
        pageNumber={state.query.meta.pageNumber}
        totalPages={state.query.meta.totalPages}
        totalCount={state.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.finance.paymentTerms.paginationLabel")}
        hasPrevious={state.query.meta.hasPrevious}
        hasNext={state.query.meta.hasNext}
        onPageChange={state.setPage}
      />
      <PaymentTermDetailPanel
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
      <PaymentTermFormModal
        open={state.formOpen}
        editing={state.editing}
        onOpenChange={state.setFormOpen}
      />
      <AdminDeleteDialog
        open={Boolean(state.deleting)}
        title={_adminOrgT("adminConsole.text.kb67de41378", {
          defaultValue: "Delete payment term?",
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
