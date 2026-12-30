import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { LayersIcon, PlusIcon } from "lucide-react"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import { ExchangeRateBulkModal } from "@/components/admin-console/master-data/currencies/exchange-rate-bulk-modal"
import { ExchangeRateFormModal } from "@/components/admin-console/master-data/currencies/exchange-rate-form-modal"
import { ExchangeRateDetailPanel } from "@/components/admin-console/master-data/currencies/exchange-rates-views"
import { MasterDataStatusFilter } from "@/components/admin-console/master-data/shared/master-data-status-filter"
import { AdminDeleteDialog } from "@/components/admin-console/shared/admin-delete-dialog"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"

export function ExchangeRatesToolbar({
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

export function ExchangeRatesOverlays({
  selected,
  formOpen,
  bulkOpen,
  editing,
  deleting,
  isDeleting,
  onCloseDetail,
  onEdit,
  onToggleActive,
  onRequestDelete,
  onFormOpenChange,
  onBulkOpenChange,
  onCancelDelete,
  onConfirmDelete,
}: Readonly<{
  selected: ExchangeRateDto | null
  formOpen: boolean
  bulkOpen: boolean
  editing: ExchangeRateDto | null
  deleting: ExchangeRateDto | null
  isDeleting: boolean
  onCloseDetail: () => void
  onEdit: (item: ExchangeRateDto) => void
  onToggleActive: (item: ExchangeRateDto) => void
  onRequestDelete: (item: ExchangeRateDto) => void
  onFormOpenChange: (open: boolean) => void
  onBulkOpenChange: (open: boolean) => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <ExchangeRateDetailPanel
        selected={selected}
        onClose={onCloseDetail}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={onRequestDelete}
      />
      <ExchangeRateFormModal open={formOpen} editing={editing} onOpenChange={onFormOpenChange} />
      <ExchangeRateBulkModal open={bulkOpen} onOpenChange={onBulkOpenChange} />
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
        isPending={isDeleting}
        onOpenChange={(o) => {
          if (!o) {
            onCancelDelete()
          }
        }}
        onConfirm={onConfirmDelete}
      />
    </>
  )
}
