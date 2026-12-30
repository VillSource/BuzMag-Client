import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CreditCardIcon, PlusIcon } from "lucide-react"
import type { PaymentMethodDto } from "@/api/generated/types/PaymentMethodDto"
import { PaymentMethodFormModal } from "@/components/admin-console/master-data/finance/payment-method-form-modal"
import {
  PaymentMethodDetailPanel,
  PaymentMethodsMobileList,
  PaymentMethodsTable,
} from "@/components/admin-console/master-data/finance/payment-methods-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { usePaymentMethodMutations, usePaymentMethodsQuery } from "@/hooks/use-master-data-finance"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function PaymentMethodsToolbar({
  search,
  category,
  status,
  onSearch,
  onCategory,
  onStatus,
  onAdd,
}: Readonly<{
  search: string
  category: string | null
  status: string
  onSearch: (v: string) => void
  onCategory: (v: string | null) => void
  onStatus: (v: string) => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <AdminSearchInput
        value={search}
        placeholder={_adminOrgT("adminConsole.text.k54f617cde1", {
          defaultValue: "Search payment methods…",
        })}
        onChange={onSearch}
      />
      <MasterDataEnumSelect
        enumKey="paymentMethodCategories"
        value={category}
        onChange={onCategory}
        placeholder={_adminOrgT("adminConsole.text.k060be00f4f", {
          defaultValue: "All categories",
        })}
        title={_adminOrgT("adminConsole.text.kac7a76eab7", { defaultValue: "Filter by Category" })}
        className="w-44"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <Button size="sm" className="ml-auto" onClick={onAdd}>
        <PlusIcon />
        {_adminOrgT("adminConsole.text.k037ec0d48a", { defaultValue: "Add Method" })}
      </Button>
    </div>
  )
}

function usePaymentMethodsTabState() {
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [category, setCategory] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<PaymentMethodDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<PaymentMethodDto | null>(null)
  const [deleting, setDeleting] = React.useState<PaymentMethodDto | null>(null)

  const keyword = useDebouncedValue(search, 250)
  const query = usePaymentMethodsQuery({
    pageNumber: page,
    keyword,
    category,
    isActive: parseActiveFilter(status),
  })
  const mutations = usePaymentMethodMutations()

  const handleToggleActive = (item: PaymentMethodDto) => {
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

  const handleSetDefault = (item: PaymentMethodDto) =>
    mutations.setDefault.mutate(
      { path: { code: item.code } },
      { onSuccess: () => setSelected({ ...item, isDefault: true }) }
    )

  return {
    setPage,
    search,
    setSearch,
    category,
    setCategory,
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

export function PaymentMethodsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const state = usePaymentMethodsTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaymentMethodsToolbar
        search={state.search}
        category={state.category}
        status={state.status}
        onSearch={(v) => {
          state.setSearch(v)
          state.setPage(1)
        }}
        onCategory={(v) => {
          state.setCategory(v)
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
        errorTitle={_adminOrgT("adminUi.masterData.finance.paymentMethods.errors.loadTitle")}
        errorDescription={_adminOrgT(
          "adminUi.masterData.finance.paymentMethods.errors.loadDescription"
        )}
        onRetry={() => void state.query.refetch()}
        emptyIcon={<CreditCardIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kcdc9686cf3", {
          defaultValue: "No payment methods found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k9b02b3cb07", {
          defaultValue: "Create a payment method or seed defaults.",
        })}
        mobileContent={
          <PaymentMethodsMobileList items={state.query.items} onSelect={state.setSelected} />
        }
        desktopContent={
          <PaymentMethodsTable items={state.query.items} onSelect={state.setSelected} />
        }
      />
      <AdminPagination
        pageNumber={state.query.meta.pageNumber}
        totalPages={state.query.meta.totalPages}
        totalCount={state.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.finance.paymentMethods.paginationLabel")}
        hasPrevious={state.query.meta.hasPrevious}
        hasNext={state.query.meta.hasNext}
        onPageChange={state.setPage}
      />
      <PaymentMethodDetailPanel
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
      <PaymentMethodFormModal
        open={state.formOpen}
        editing={state.editing}
        onOpenChange={state.setFormOpen}
      />
      <AdminDeleteDialog
        open={Boolean(state.deleting)}
        title={_adminOrgT("adminConsole.text.k3aec6c6770", {
          defaultValue: "Delete payment method?",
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
