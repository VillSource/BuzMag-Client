import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArrowLeftRightIcon, LayersIcon, PlusIcon } from "lucide-react"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import { ExchangeRateBulkModal } from "@/components/admin-console/master-data/currencies/exchange-rate-bulk-modal"
import { ExchangeRateFormModal } from "@/components/admin-console/master-data/currencies/exchange-rate-form-modal"
import {
  ExchangeRateDetailPanel,
  ExchangeRatesMobileList,
  ExchangeRatesTable,
} from "@/components/admin-console/master-data/currencies/exchange-rates-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { useExchangeRateMutations, useExchangeRatesQuery } from "@/hooks/use-master-data-currencies"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function ExchangeRatesToolbar({
  baseCurrency,
  targetCurrency,
  rateType,
  status,
  onBase,
  onTarget,
  onRateType,
  onStatus,
  onBulk,
  onAdd,
}: Readonly<{
  baseCurrency: string | null
  targetCurrency: string | null
  rateType: string | null
  status: string
  onBase: (v: string | null) => void
  onTarget: (v: string | null) => void
  onRateType: (v: string | null) => void
  onStatus: (v: string) => void
  onBulk: () => void
  onAdd: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 md:px-6">
      <MasterDataLookupSelect
        lookupKey="currencies"
        value={baseCurrency}
        onChange={onBase}
        placeholder={_adminOrgT("adminConsole.text.kb952414740", { defaultValue: "Base currency" })}
        title={_adminOrgT("adminConsole.text.kc9794de39d", {
          defaultValue: "Filter by Base Currency",
        })}
        className="w-40"
      />
      <MasterDataLookupSelect
        lookupKey="currencies"
        value={targetCurrency}
        onChange={onTarget}
        placeholder={_adminOrgT("adminConsole.text.k3da2599f1c", {
          defaultValue: "Target currency",
        })}
        title={_adminOrgT("adminConsole.text.ka32c13a4c4", {
          defaultValue: "Filter by Target Currency",
        })}
        className="w-40"
      />
      <MasterDataEnumSelect
        enumKey="exchangeRateTypes"
        value={rateType}
        onChange={onRateType}
        placeholder={_adminOrgT("adminConsole.text.k30c8a0fc9c", { defaultValue: "All types" })}
        title={_adminOrgT("adminConsole.text.kecbbc9f96b", { defaultValue: "Filter by Rate Type" })}
        className="w-36"
      />
      <MasterDataStatusFilter value={status} onChange={onStatus} />
      <div className="ml-auto flex items-center gap-1.5">
        <Button size="sm" variant="outline" onClick={onBulk}>
          <LayersIcon />
          {_adminOrgT("adminConsole.text.kee46c50237", { defaultValue: "Bulk Upsert" })}
        </Button>
        <Button size="sm" onClick={onAdd}>
          <PlusIcon />
          {_adminOrgT("adminConsole.text.k4c63adc520", { defaultValue: "Add Rate" })}
        </Button>
      </div>
    </div>
  )
}

export function ExchangeRatesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [page, setPage] = React.useState(1)
  const [baseCurrency, setBaseCurrency] = React.useState<string | null>(null)
  const [targetCurrency, setTargetCurrency] = React.useState<string | null>(null)
  const [rateType, setRateType] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState("all")
  const [selected, setSelected] = React.useState<ExchangeRateDto | null>(null)
  const [formOpen, setFormOpen] = React.useState(false)
  const [bulkOpen, setBulkOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<ExchangeRateDto | null>(null)
  const [deleting, setDeleting] = React.useState<ExchangeRateDto | null>(null)

  const query = useExchangeRatesQuery({
    pageNumber: page,
    baseCurrencyCode: baseCurrency,
    targetCurrencyCode: targetCurrency,
    rateType,
    isActive: parseActiveFilter(status),
  })
  const mutations = useExchangeRateMutations()

  const handleToggleActive = (item: ExchangeRateDto) => {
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
      <ExchangeRatesToolbar
        baseCurrency={baseCurrency}
        targetCurrency={targetCurrency}
        rateType={rateType}
        status={status}
        onBase={(v) => {
          setBaseCurrency(v)
          setPage(1)
        }}
        onTarget={(v) => {
          setTargetCurrency(v)
          setPage(1)
        }}
        onRateType={(v) => {
          setRateType(v)
          setPage(1)
        }}
        onStatus={(v) => {
          setStatus(v)
          setPage(1)
        }}
        onBulk={() => setBulkOpen(true)}
        onAdd={() => {
          setEditing(null)
          setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={query.items.length === 0}
        errorTitle="Failed to load exchange rates"
        errorDescription="Could not fetch exchange rates."
        onRetry={() => void query.refetch()}
        emptyIcon={<ArrowLeftRightIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kb36619bf58", {
          defaultValue: "No exchange rates found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k617ee86fb9", {
          defaultValue: "Add a new exchange rate or use Bulk Upsert.",
        })}
        mobileContent={<ExchangeRatesMobileList items={query.items} onSelect={setSelected} />}
        desktopContent={<ExchangeRatesTable items={query.items} onSelect={setSelected} />}
      />
      <AdminPagination
        pageNumber={query.meta.pageNumber}
        totalPages={query.meta.totalPages}
        totalCount={query.meta.totalCount}
        itemLabel="exchange rates"
        hasPrevious={query.meta.hasPrevious}
        hasNext={query.meta.hasNext}
        onPageChange={setPage}
      />
      <ExchangeRateDetailPanel
        selected={selected}
        onClose={() => setSelected(null)}
        onEdit={(item) => {
          setEditing(item)
          setFormOpen(true)
        }}
        onToggleActive={handleToggleActive}
        onDelete={setDeleting}
      />
      <ExchangeRateFormModal open={formOpen} editing={editing} onOpenChange={setFormOpen} />
      <ExchangeRateBulkModal open={bulkOpen} onOpenChange={setBulkOpen} />
      <AdminDeleteDialog
        open={Boolean(deleting)}
        title={_adminOrgT("adminConsole.text.k1ae6e9afe5", {
          defaultValue: "Delete exchange rate?",
        })}
        targetName={
          deleting
            ? `${deleting.baseCurrencyCode}/${deleting.targetCurrencyCode} (${deleting.effectiveDate})`
            : ""
        }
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
