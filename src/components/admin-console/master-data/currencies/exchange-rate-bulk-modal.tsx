import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const updateRow = (id: string, patch: Partial<BulkRow>) =>
    onChange((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>
          {_adminOrgT("adminConsole.text.ka497640d0e", { defaultValue: "Target Rates" })}
        </Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange((prev) => [...prev, createEmptyRow()])}
        >
          <PlusIcon />
          {_adminOrgT("adminConsole.text.k680a268225", { defaultValue: "Add Row" })}
        </Button>
      </div>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-[1fr_110px_80px_auto] items-center gap-2">
            <MasterDataLookupSelect
              lookupKey="currencies"
              value={row.targetCurrencyCode}
              onChange={(val) => updateRow(row.id, { targetCurrencyCode: val })}
              placeholder={_adminOrgT("adminConsole.text.ke782c6f4e2", { defaultValue: "Target…" })}
              title={_adminOrgT("adminConsole.text.k649360f778", {
                defaultValue: "Select Target Currency",
              })}
            />
            <Input
              type="number"
              step="any"
              placeholder={_adminOrgT("adminConsole.text.k3a9c736b31", { defaultValue: "Rate" })}
              value={row.rate}
              onChange={(e) => updateRow(row.id, { rate: e.target.value })}
            />
            <Input
              type="number"
              min="1"
              placeholder={_adminOrgT("adminConsole.text.kf6b935ab33", { defaultValue: "Unit" })}
              value={row.unitMultiplier}
              onChange={(e) => updateRow(row.id, { unitMultiplier: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={rows.length === 1}
              onClick={() => onChange((prev) => prev.filter((item) => item.id !== row.id))}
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>
            {_adminOrgT("adminConsole.text.k83d6c7fd79", { defaultValue: "Base Currency *" })}
          </Label>
          <MasterDataLookupSelect
            lookupKey="currencies"
            value={baseCurrency}
            onChange={setBaseCurrency}
            placeholder={_adminOrgT("adminConsole.text.k3051ecffb1", {
              defaultValue: "Select base…",
            })}
            title={_adminOrgT("adminConsole.text.k822f544cb7", {
              defaultValue: "Select Base Currency",
            })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>
            {_adminOrgT("adminConsole.text.k168bb3d9de", { defaultValue: "Rate Type *" })}
          </Label>
          <MasterDataEnumSelect
            enumKey="exchangeRateTypes"
            value={rateType}
            onChange={setRateType}
            placeholder={_adminOrgT("adminConsole.text.k937d9ce567", {
              defaultValue: "Select type…",
            })}
            title={_adminOrgT("adminConsole.text.kadd3837ce1", {
              defaultValue: "Select Rate Type",
            })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bulk-fx-date">
            {_adminOrgT("adminConsole.text.ka15376165c", { defaultValue: "Effective Date *" })}
          </Label>
          <Input
            id="bulk-fx-date"
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bulk-fx-source">
            {_adminOrgT("adminConsole.text.k6da13addb0", { defaultValue: "Source" })}
          </Label>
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
