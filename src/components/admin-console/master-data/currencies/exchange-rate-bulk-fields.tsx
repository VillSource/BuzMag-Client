import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface BulkRow {
  id: string
  targetCurrencyCode: string | null
  rate: string
  unitMultiplier: string
}

export function BulkHeaderFields({
  baseCurrency,
  rateType,
  effectiveDate,
  source,
  onBaseCurrency,
  onRateType,
  onEffectiveDate,
  onSource,
}: Readonly<{
  baseCurrency: string | null
  rateType: string | null
  effectiveDate: string
  source: string
  onBaseCurrency: (v: string | null) => void
  onRateType: (v: string | null) => void
  onEffectiveDate: (v: string) => void
  onSource: (v: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.k83d6c7fd79", { defaultValue: "Base Currency *" })}
        </Label>
        <MasterDataLookupSelect
          lookupKey="currencies"
          value={baseCurrency}
          onChange={onBaseCurrency}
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
          onChange={onRateType}
          placeholder={_adminOrgT("adminConsole.text.k937d9ce567", {
            defaultValue: "Select type…",
          })}
          title={_adminOrgT("adminConsole.text.kadd3837ce1", { defaultValue: "Select Rate Type" })}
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
          onChange={(e) => onEffectiveDate(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bulk-fx-source">
          {_adminOrgT("adminConsole.text.k6da13addb0", { defaultValue: "Source" })}
        </Label>
        <Input
          id="bulk-fx-source"
          value={source}
          onChange={(e) => onSource(e.target.value)}
          placeholder={_adminOrgT(
            "adminUi.masterData.currencies.exchangeRates.form.sourcePlaceholderShort"
          )}
        />
      </div>
    </div>
  )
}

export function BulkRowsEditor({
  rows,
  onAddRow,
  onChange,
}: Readonly<{
  rows: BulkRow[]
  onAddRow: () => void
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
        <Button type="button" variant="outline" size="sm" onClick={onAddRow}>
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
