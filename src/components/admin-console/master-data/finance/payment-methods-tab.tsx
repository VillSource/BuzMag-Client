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

export function PaymentMethodsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaymentMethodsToolbar
        search={search}
        category={category}
        status={status}
        onSearch={(v) => {
          setSearch(v)
          setPage(1)
        }}
        onCategory={(v) => {
          setCategory(v)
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
        errorTitle="Failed to load payment methods"
        errorDescription="Could not fetch payment methods."
        onRetry={() => void query.refetch()}
        emptyIcon={<CreditCardIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kcdc9686cf3", {
          defaultValue: "No payment methods found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k9b02b3cb07", {
          defaultValue: "Create a payment method or seed defaults.",
        })}
        mobileContent={<PaymentMethodsMobileList items={query.items} onSelect={setSelected} />}
        desktopContent={<PaymentMethodsTable items={query.items} onSelect={setSelected} />}
      />
      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="payment methods"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <PaymentMethodDetailPanel
        selected={selected}
        isSettingDefault={mutations.setDefault.isPending}
        onClose={() => setSelected(null)}
        onSetDefault={(item) =>
          mutations.setDefault.mutate(
            { path: { code: item.code } },
            { onSuccess: () => setSelected({ ...item, isDefault: true }) }
          )
        }
        onEdit={(item) => {
          setEditing(item)
          setFormOpen(true)
        }}
        onToggleActive={handleToggleActive}
        onDelete={setDeleting}
      />
      <PaymentMethodFormModal open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <AdminDeleteDialog
        open={Boolean(deleting)}
        title={_adminOrgT("adminConsole.text.k3aec6c6770", {
          defaultValue: "Delete payment method?",
        })}
        targetName={deleting ? `${deleting.code} (${deleting.name})` : ""}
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
