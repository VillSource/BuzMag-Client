import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArrowLeftRightIcon } from "lucide-react"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import {
  ExchangeRatesOverlays,
  ExchangeRatesToolbar,
} from "@/components/admin-console/master-data/currencies/exchange-rates-sections"
import {
  ExchangeRatesMobileList,
  ExchangeRatesTable,
} from "@/components/admin-console/master-data/currencies/exchange-rates-views"
import { MasterDataListViewport } from "@/components/admin-console/master-data/shared/master-data-list-viewport"
import { AdminPagination } from "@/components/admin-console/shared/admin-pagination"
import { useExchangeRateMutations, useExchangeRatesQuery } from "@/hooks/use-master-data-currencies"
import { parseActiveFilter } from "@/lib/master-data/master-data-parsers"

function useExchangeRatesTabState() {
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
    if (!deleting) return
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
    baseCurrency,
    setBaseCurrency,
    targetCurrency,
    setTargetCurrency,
    rateType,
    setRateType,
    status,
    setStatus,
    selected,
    setSelected,
    formOpen,
    setFormOpen,
    bulkOpen,
    setBulkOpen,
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

export function ExchangeRatesTab() {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const s = useExchangeRatesTabState()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ExchangeRatesToolbar
        baseCurrency={s.baseCurrency}
        targetCurrency={s.targetCurrency}
        rateType={s.rateType}
        status={s.status}
        onBase={(v) => {
          s.setBaseCurrency(v)
          s.setPage(1)
        }}
        onTarget={(v) => {
          s.setTargetCurrency(v)
          s.setPage(1)
        }}
        onRateType={(v) => {
          s.setRateType(v)
          s.setPage(1)
        }}
        onStatus={(v) => {
          s.setStatus(v)
          s.setPage(1)
        }}
        onBulk={() => s.setBulkOpen(true)}
        onAdd={() => {
          s.setEditing(null)
          s.setFormOpen(true)
        }}
      />
      <MasterDataListViewport
        isLoading={s.query.isLoading}
        isError={s.query.isError}
        isEmpty={s.query.items.length === 0}
        errorTitle={_adminOrgT("adminUi.masterData.currencies.exchangeRates.errors.loadTitle")}
        errorDescription={_adminOrgT(
          "adminUi.masterData.currencies.exchangeRates.errors.loadDescription"
        )}
        onRetry={() => void s.query.refetch()}
        emptyIcon={<ArrowLeftRightIcon />}
        emptyTitle={_adminOrgT("adminConsole.text.kb36619bf58", {
          defaultValue: "No exchange rates found",
        })}
        emptyDescription={_adminOrgT("adminConsole.text.k617ee86fb9", {
          defaultValue: "Add a new exchange rate or use Bulk Upsert.",
        })}
        mobileContent={<ExchangeRatesMobileList items={s.query.items} onSelect={s.setSelected} />}
        desktopContent={<ExchangeRatesTable items={s.query.items} onSelect={s.setSelected} />}
      />
      <AdminPagination
        pageNumber={s.query.meta.pageNumber}
        totalPages={s.query.meta.totalPages}
        totalCount={s.query.meta.totalCount}
        itemLabel={_adminOrgT("adminUi.masterData.currencies.exchangeRates.paginationLabel")}
        hasPrevious={s.query.meta.hasPrevious}
        hasNext={s.query.meta.hasNext}
        onPageChange={s.setPage}
      />
      <ExchangeRatesOverlays
        selected={s.selected}
        formOpen={s.formOpen}
        bulkOpen={s.bulkOpen}
        editing={s.editing}
        deleting={s.deleting}
        isDeleting={s.mutations.remove.isPending}
        onCloseDetail={() => s.setSelected(null)}
        onEdit={(item) => {
          s.setEditing(item)
          s.setFormOpen(true)
        }}
        onToggleActive={s.handleToggleActive}
        onRequestDelete={s.setDeleting}
        onFormOpenChange={s.setFormOpen}
        onBulkOpenChange={s.setBulkOpen}
        onCancelDelete={() => s.setDeleting(null)}
        onConfirmDelete={s.handleDeleteConfirm}
      />
    </div>
  )
}
