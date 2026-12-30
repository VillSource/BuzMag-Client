import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  BulkHeaderFields,
  type BulkRow,
  BulkRowsEditor,
} from "@/components/admin-console/master-data/currencies/exchange-rate-bulk-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useExchangeRateMutations } from "@/hooks/use-master-data-currencies"

function createEmptyRow(): BulkRow {
  return {
    id: crypto.randomUUID(),
    targetCurrencyCode: null,
    rate: "",
    unitMultiplier: "1",
  }
}

function BulkUpsertFormBody({
  onClose,
  onPendingChange,
}: Readonly<{
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { bulkUpsert } = useExchangeRateMutations()
  const [baseCurrency, setBaseCurrency] = React.useState<string | null>(null)
  const [rateType, setRateType] = React.useState<string | null>("SPOT")
  const [effectiveDate, setEffectiveDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  )
  const [source, setSource] = React.useState("")
  const [rows, setRows] = React.useState<BulkRow[]>(() => [createEmptyRow()])

  React.useEffect(() => {
    onPendingChange(bulkUpsert.isPending)
  }, [bulkUpsert.isPending, onPendingChange])

  const validRows = rows.filter(
    (r) => r.targetCurrencyCode && r.targetCurrencyCode !== baseCurrency && Number(r.rate) > 0
  )

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!baseCurrency || !rateType || !effectiveDate || validRows.length === 0) {
      return
    }
    bulkUpsert.mutate(
      {
        body: {
          rates: validRows.map((r) => ({
            baseCurrencyCode: baseCurrency,
            targetCurrencyCode: r.targetCurrencyCode ?? "",
            rateType,
            rate: Number(r.rate),
            unitMultiplier: Number(r.unitMultiplier) || 1,
            effectiveDate,
            source: source.trim() || null,
          })),
        },
      },
      { onSuccess: onClose }
    )
  }

  return (
    <form id="bulk-fx-form" onSubmit={handleSubmit} className="space-y-4">
      <BulkHeaderFields
        baseCurrency={baseCurrency}
        rateType={rateType}
        effectiveDate={effectiveDate}
        source={source}
        onBaseCurrency={setBaseCurrency}
        onRateType={setRateType}
        onEffectiveDate={setEffectiveDate}
        onSource={setSource}
      />
      <BulkRowsEditor
        rows={rows}
        onAddRow={() => setRows((prev) => [...prev, createEmptyRow()])}
        onChange={setRows}
      />
    </form>
  )
}

export function ExchangeRateBulkModal({
  open,
  onOpenChange,
}: Readonly<{
  open: boolean
  onOpenChange: (open: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [isPending, setIsPending] = React.useState(false)

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={_adminOrgT("adminConsole.text.k7c6bbc1177", {
        defaultValue: "Bulk Upsert Exchange Rates",
      })}
      description={_adminOrgT("adminConsole.text.k1f54e702c6", {
        defaultValue: "Insert or update multiple daily rates for a base currency in one request.",
      })}
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="bulk-fx-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("adminConsole.text.k745f4d7c0a", { defaultValue: "Upsert Rates" })}
          </Button>
        </>
      }
    >
      {open && (
        <BulkUpsertFormBody onClose={() => onOpenChange(false)} onPendingChange={setIsPending} />
      )}
    </AdminResponsiveModal>
  )
}
