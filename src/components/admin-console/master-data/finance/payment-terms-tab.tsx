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

export function PaymentTermsTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PaymentTermsToolbar
        search={search}
        status={status}
        onSearch={(v) => {
          setSearch(v)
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
        errorTitle="Failed to load payment terms"
        errorDescription="Could not fetch payment terms."
        onRetry={() => void query.refetch()}
        emptyIcon={<CalendarClockIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kc2efcc78fd", {
          defaultValue: "No payment terms found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k11319b3752", {
          defaultValue: "Create a payment term or seed defaults.",
        })}
        mobileContent={<PaymentTermsMobileList items={query.items} onSelect={setSelected} />}
        desktopContent={<PaymentTermsTable items={query.items} onSelect={setSelected} />}
      />
      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="payment terms"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <PaymentTermDetailPanel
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
      <PaymentTermFormModal open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <AdminDeleteDialog
        open={Boolean(deleting)}
        title={_adminOrgT("adminConsole.text.kb67de41378", {
          defaultValue: "Delete payment term?",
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
