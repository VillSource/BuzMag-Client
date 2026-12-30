import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface TaxCodeFormState {
  code: string
  name: string
  internationalName: string
  taxType: string | null
  rate: string
  roundingMode: string | null
  isInclusive: boolean
  isRecoverable: boolean
  salesGl: string
  purchaseGl: string
}

interface TaxCodeFieldsProps {
  form: TaxCodeFormState
  isEditing: boolean
  patch: (next: Partial<TaxCodeFormState>) => void
}

function TaxCodeIdentityFields({ form, isEditing, patch }: Readonly<TaxCodeFieldsProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="tax-code">
          {_adminOrgT("adminConsole.text.k35c173445b", { defaultValue: "Code *" })}
        </Label>
        <Input
          id="tax-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.finance.taxCodes.form.codePlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label>{_adminOrgT("adminConsole.text.kfb7b9cdc3e", { defaultValue: "Tax Type *" })}</Label>
        <MasterDataEnumSelect
          enumKey="taxTypes"
          value={form.taxType}
          onChange={(v) => patch({ taxType: v })}
          placeholder={_adminOrgT("adminConsole.text.kd9a8e55272", {
            defaultValue: "Select tax type…",
          })}
          title={_adminOrgT("adminConsole.text.k275ac330df", { defaultValue: "Select Tax Type" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="tax-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="tax-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
    </>
  )
}

function TaxCodeAccountingFields({
  form,
  patch,
}: Readonly<{
  form: TaxCodeFormState
  patch: (next: Partial<TaxCodeFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="tax-rate">
          {_adminOrgT("adminConsole.text.k6552dc50ca", { defaultValue: "Rate (%) *" })}
        </Label>
        <Input
          id="tax-rate"
          type="number"
          step="any"
          min="0"
          value={form.rate}
          onChange={(e) => patch({ rate: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.k9a0fe65fd4", { defaultValue: "Rounding Mode" })}
        </Label>
        <MasterDataEnumSelect
          enumKey="roundingModes"
          value={form.roundingMode}
          onChange={(v) => patch({ roundingMode: v })}
          placeholder={_adminOrgT("adminConsole.text.kcca051c603", {
            defaultValue: "Rounding mode…",
          })}
          title={_adminOrgT("adminConsole.text.k1b602c728c", {
            defaultValue: "Select Rounding Mode",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-sales-gl">
          {_adminOrgT("adminConsole.text.k8679de1ea6", { defaultValue: "Sales GL Account" })}
        </Label>
        <Input
          id="tax-sales-gl"
          value={form.salesGl}
          onChange={(e) => patch({ salesGl: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k5d21df2e77", {
            defaultValue: "Optional GL code",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-purchase-gl">
          {_adminOrgT("adminConsole.text.ke45971bbcb", { defaultValue: "Purchase GL Account" })}
        </Label>
        <Input
          id="tax-purchase-gl"
          value={form.purchaseGl}
          onChange={(e) => patch({ purchaseGl: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k5d21df2e77", {
            defaultValue: "Optional GL code",
          })}
        />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isInclusive}
            onCheckedChange={(v) => patch({ isInclusive: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.kecf56e912d", { defaultValue: "Tax Inclusive" })}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isRecoverable}
            onCheckedChange={(v) => patch({ isRecoverable: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.kd49fb58b3f", { defaultValue: "Recoverable" })}
        </label>
      </div>
    </>
  )
}

export function TaxCodeFields({ form, isEditing, patch }: Readonly<TaxCodeFieldsProps>) {
  return (
    <>
      <TaxCodeIdentityFields form={form} isEditing={isEditing} patch={patch} />
      <TaxCodeAccountingFields form={form} patch={patch} />
    </>
  )
}
