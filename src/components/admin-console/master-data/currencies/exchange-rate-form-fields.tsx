import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface RateFormState {
  baseCurrency: string | null
  targetCurrency: string | null
  rateType: string | null
  rate: string
  unitMultiplier: string
  effectiveDate: string
  expiryDate: string
  source: string
}

function ExchangeRatePairFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: RateFormState
  isEditing: boolean
  patch: (next: Partial<RateFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.k83d6c7fd79", { defaultValue: "Base Currency *" })}
        </Label>
        <MasterDataLookupSelect
          lookupKey="currencies"
          value={form.baseCurrency}
          onChange={(v) => patch({ baseCurrency: v })}
          disabled={isEditing}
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
          {_adminOrgT("adminConsole.text.k807896ec64", { defaultValue: "Target Currency *" })}
        </Label>
        <MasterDataLookupSelect
          lookupKey="currencies"
          value={form.targetCurrency}
          onChange={(v) => patch({ targetCurrency: v })}
          disabled={isEditing}
          placeholder={_adminOrgT("adminConsole.text.ka2c419e375", {
            defaultValue: "Select target…",
          })}
          title={_adminOrgT("adminConsole.text.k649360f778", {
            defaultValue: "Select Target Currency",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.k168bb3d9de", { defaultValue: "Rate Type *" })}
        </Label>
        <MasterDataEnumSelect
          enumKey="exchangeRateTypes"
          value={form.rateType}
          onChange={(v) => patch({ rateType: v })}
          disabled={isEditing}
          placeholder={_adminOrgT("adminConsole.text.kd5f8a9190b", {
            defaultValue: "Select rate type…",
          })}
          title={_adminOrgT("adminConsole.text.kadd3837ce1", { defaultValue: "Select Rate Type" })}
        />
      </div>
    </>
  )
}

function ExchangeRateDetailFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: RateFormState
  isEditing: boolean
  patch: (next: Partial<RateFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="fx-rate">
          {_adminOrgT("adminConsole.text.kdfd9a08e03", { defaultValue: "Rate *" })}
        </Label>
        <Input
          id="fx-rate"
          type="number"
          step="any"
          value={form.rate}
          onChange={(e) => patch({ rate: e.target.value })}
          placeholder={_adminOrgT(
            "adminUi.masterData.currencies.exchangeRates.form.ratePlaceholder"
          )}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-multiplier">
          {_adminOrgT("adminConsole.text.kd23d2f84a7", { defaultValue: "Unit Multiplier" })}
        </Label>
        <Input
          id="fx-multiplier"
          type="number"
          min="1"
          value={form.unitMultiplier}
          onChange={(e) => patch({ unitMultiplier: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-effective">
          {_adminOrgT("adminConsole.text.ka15376165c", { defaultValue: "Effective Date *" })}
        </Label>
        <Input
          id="fx-effective"
          type="date"
          value={form.effectiveDate}
          disabled={isEditing}
          onChange={(e) => patch({ effectiveDate: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-expiry">
          {_adminOrgT("adminConsole.text.k8d00705083", { defaultValue: "Expiry Date" })}
        </Label>
        <Input
          id="fx-expiry"
          type="date"
          value={form.expiryDate}
          onChange={(e) => patch({ expiryDate: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-source">
          {_adminOrgT("adminConsole.text.k6da13addb0", { defaultValue: "Source" })}
        </Label>
        <Input
          id="fx-source"
          value={form.source}
          onChange={(e) => patch({ source: e.target.value })}
          placeholder={_adminOrgT(
            "adminUi.masterData.currencies.exchangeRates.form.sourcePlaceholder"
          )}
        />
      </div>
    </>
  )
}

export function ExchangeRateFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: RateFormState
  isEditing: boolean
  patch: (next: Partial<RateFormState>) => void
}>) {
  return (
    <>
      <ExchangeRatePairFields form={form} isEditing={isEditing} patch={patch} />
      <ExchangeRateDetailFields form={form} isEditing={isEditing} patch={patch} />
    </>
  )
}
