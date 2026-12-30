import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface UomFormState {
  code: string
  name: string
  internationalName: string
  symbol: string
  dimension: string | null
  decimalPlaces: string
  roundingMode: string | null
  isBaseUnit: boolean
}

interface UomFieldsProps {
  form: UomFormState
  isEditing: boolean
  patch: (next: Partial<UomFormState>) => void
}

function UomPrecisionFields({
  form,
  patch,
}: Readonly<{
  form: UomFormState
  patch: (next: Partial<UomFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.ke6ab67e26c", { defaultValue: "Dimension *" })}
        </Label>
        <MasterDataEnumSelect
          enumKey="uomDimensions"
          value={form.dimension}
          onChange={(v) => patch({ dimension: v })}
          placeholder={_adminOrgT("adminConsole.text.kd6b811f646", {
            defaultValue: "Select dimension…",
          })}
          title={_adminOrgT("adminConsole.text.k694efa70a5", { defaultValue: "Select Dimension" })}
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
          placeholder={_adminOrgT("adminConsole.text.k7deecedd85", {
            defaultValue: "Select rounding…",
          })}
          title={_adminOrgT("adminConsole.text.k1b602c728c", {
            defaultValue: "Select Rounding Mode",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-decimals">
          {_adminOrgT("adminConsole.text.ka41ae3aa16", { defaultValue: "Decimal Places" })}
        </Label>
        <Input
          id="uom-decimals"
          type="number"
          min="0"
          max="8"
          value={form.decimalPlaces}
          onChange={(e) => patch({ decimalPlaces: e.target.value })}
        />
      </div>
      <div className="flex items-end pb-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isBaseUnit}
            onCheckedChange={(v) => patch({ isBaseUnit: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.k95eb61832c", { defaultValue: "Base Unit for Dimension" })}
        </label>
      </div>
    </>
  )
}

export function UomFields({ form, isEditing, patch }: Readonly<UomFieldsProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="uom-code">
          {_adminOrgT("adminConsole.text.k35c173445b", { defaultValue: "Code *" })}
        </Label>
        <Input
          id="uom-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.uom.form.codePlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-symbol">
          {_adminOrgT("adminConsole.text.kf78d50fc63", { defaultValue: "Symbol *" })}
        </Label>
        <Input
          id="uom-symbol"
          value={form.symbol}
          onChange={(e) => patch({ symbol: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.uom.form.symbolPlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="uom-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="uom-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
      <UomPrecisionFields form={form} patch={patch} />
    </>
  )
}
