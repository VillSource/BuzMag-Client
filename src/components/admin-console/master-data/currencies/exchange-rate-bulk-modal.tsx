import * as React from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useExchangeRateMutations } from "@/hooks/use-master-data-currencies"

interface BulkRow {
  id: string
  targetCurrencyCode: string | null
  rate: string
  unitMultiplier: string
}

function createEmptyRow(): BulkRow {
  return {
    id: crypto.randomUUID(),
    targetCurrencyCode: null,
    rate: "",
    unitMultiplier: "1",
  }
}

function BulkRowsEditor({
  rows,
  onChange,
}: Readonly<{
  rows: BulkRow[]
  onChange: React.Dispatch<React.SetStateAction<BulkRow[]>>
}>) {
  const updateRow = (id: string, patch: Partial<BulkRow>) =>
    onChange((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Target Rates</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange((prev) => [...prev, createEmptyRow()])}
        >
          <PlusIcon />
          Add Row
        </Button>
      </div>
      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-[1fr_110px_80px_auto] items-center gap-2"
          >
            <MasterDataLookupSelect
              lookupKey="currencies"
              value={row.targetCurrencyCode}
              onChange={(val) => updateRow(row.id, { targetCurrencyCode: val })}
              placeholder="Target…"
              title="Select Target Currency"
            />
            <Input
              type="number"
              step="any"
              placeholder="Rate"
              value={row.rate}
              onChange={(e) => updateRow(row.id, { rate: e.target.value })}
            />
            <Input
              type="number"
              min="1"
              placeholder="Unit"
              value={row.unitMultiplier}
              onChange={(e) =>
                updateRow(row.id, { unitMultiplier: e.target.value })
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={rows.length === 1}
              onClick={() =>
                onChange((prev) => prev.filter((item) => item.id !== row.id))
              }
            >
              <Trash2Icon className="size-4 text-muted-foreground" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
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
    (r) =>
      r.targetCurrencyCode &&
      r.targetCurrencyCode !== baseCurrency &&
      Number(r.rate) > 0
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Base Currency *</Label>
          <MasterDataLookupSelect
            lookupKey="currencies"
            value={baseCurrency}
            onChange={setBaseCurrency}
            placeholder="Select base…"
            title="Select Base Currency"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Rate Type *</Label>
          <MasterDataEnumSelect
            enumKey="exchangeRateTypes"
            value={rateType}
            onChange={setRateType}
            placeholder="Select type…"
            title="Select Rate Type"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bulk-fx-date">Effective Date *</Label>
          <Input
            id="bulk-fx-date"
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bulk-fx-source">Source</Label>
          <Input
            id="bulk-fx-source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="e.g. BOT"
          />
        </div>
      </div>
      <BulkRowsEditor rows={rows} onChange={setRows} />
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
  const [isPending, setIsPending] = React.useState(false)

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title="Bulk Upsert Exchange Rates"
      description="Insert or update multiple daily rates for a base currency in one request."
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="bulk-fx-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Upsert Rates
          </Button>
        </>
      }
    >
      {open && (
        <BulkUpsertFormBody
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
