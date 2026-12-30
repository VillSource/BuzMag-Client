import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export interface LegalEntityFormState {
  code: string
  countryCode: string
  legalName: string
  intlName: string
  taxId: string
  baseCurrency: string
  regNumber: string
  fiscalYearStartMonth: string
  timeZoneId: string
  tradeName: string
  hoBranchCode: string
  hoName: string
  hoIntlName: string
  hoRawAddress: string
}

type FieldChange = <K extends keyof LegalEntityFormState>(
  key: K,
  value: LegalEntityFormState[K]
) => void

function LegalEntityHqFields({
  form,
  onChange,
}: Readonly<{
  form: LegalEntityFormState
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <span className="text-xs font-medium text-muted-foreground">
        {_adminOrgT("organization.text.kce7462acba", {
          defaultValue: "Optional Head Office & Branding",
        })}
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k5d87cc7066", { defaultValue: "Trade name" })}
          </FieldLabel>
          <Input
            value={form.tradeName}
            placeholder={_adminOrgT("organization.text.k3a2ac9d614", {
              defaultValue: "Doing business as",
            })}
            onChange={(e) => onChange("tradeName", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kb4f3ddefbf", { defaultValue: "HQ branch code" })}
          </FieldLabel>
          <Input
            value={form.hoBranchCode}
            placeholder="00000"
            onChange={(e) => onChange("hoBranchCode", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.ka59ef285e8", { defaultValue: "HQ branch name" })}
          </FieldLabel>
          <Input
            value={form.hoName}
            placeholder={_adminOrgT("organization.text.k7556e1a9f6", {
              defaultValue: "Head Office",
            })}
            onChange={(e) => onChange("hoName", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kce7344efd6", { defaultValue: "HQ international name" })}
          </FieldLabel>
          <Input
            value={form.hoIntlName}
            placeholder={_adminOrgT("organization.text.k7556e1a9f6", {
              defaultValue: "Head Office",
            })}
            onChange={(e) => onChange("hoIntlName", e.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k1a9bc56a82", { defaultValue: "HQ address" })}
        </FieldLabel>
        <Input
          value={form.hoRawAddress}
          placeholder={_adminOrgT("organization.text.k6f271ce78d", {
            defaultValue: "Full street address",
          })}
          onChange={(e) => onChange("hoRawAddress", e.target.value)}
        />
      </Field>
    </div>
  )
}

function LegalEntityFiscalFields({
  form,
  onChange,
}: Readonly<{
  form: LegalEntityFormState
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k53581f0061", { defaultValue: "Tax ID *" })}
          </FieldLabel>
          <Input value={form.taxId} onChange={(e) => onChange("taxId", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k3b1788e371", { defaultValue: "Base currency *" })}
          </FieldLabel>
          <Input
            value={form.baseCurrency}
            placeholder={_adminOrgT("orgUi.shared.currencyPlaceholder")}
            onChange={(e) => onChange("baseCurrency", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k9ba7d22fda", { defaultValue: "Reg. number" })}
          </FieldLabel>
          <Input
            value={form.regNumber}
            placeholder={_adminOrgT("organization.text.k0c6c4102d4", { defaultValue: "Optional" })}
            onChange={(e) => onChange("regNumber", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k8637abf190", {
              defaultValue: "Fiscal year start month",
            })}
          </FieldLabel>
          <Input
            type="number"
            min={1}
            max={12}
            value={form.fiscalYearStartMonth}
            onChange={(e) => onChange("fiscalYearStartMonth", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.keea79afd83", { defaultValue: "Time zone" })}
          </FieldLabel>
          <Input
            value={form.timeZoneId}
            placeholder={_adminOrgT("orgUi.legalEntities.form.timeZonePlaceholder")}
            onChange={(e) => onChange("timeZoneId", e.target.value)}
          />
        </Field>
      </div>
    </>
  )
}

export function LegalEntityFormFields({
  form,
  isEdit,
  onChange,
}: Readonly<{
  form: LegalEntityFormState
  isEdit: boolean
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k35c173445b", { defaultValue: "Code *" })}
          </FieldLabel>
          <Input
            value={form.code}
            placeholder={_adminOrgT("orgUi.legalEntities.form.codePlaceholder")}
            onChange={(e) => onChange("code", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k380ac5a0fb", { defaultValue: "Country code *" })}
          </FieldLabel>
          <Input
            value={form.countryCode}
            disabled={isEdit}
            placeholder={_adminOrgT("orgUi.legalEntities.form.countryPlaceholder")}
            onChange={(e) => onChange("countryCode", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k9416f1d3b0", { defaultValue: "Legal name *" })}
          </FieldLabel>
          <Input
            value={form.legalName}
            placeholder={_adminOrgT("organization.text.ke4450c499e", {
              defaultValue: "Local legal name",
            })}
            onChange={(e) => onChange("legalName", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kdf411eb729", { defaultValue: "International name *" })}
          </FieldLabel>
          <Input
            value={form.intlName}
            placeholder={_adminOrgT("organization.text.kb35e18a069", {
              defaultValue: "International name",
            })}
            onChange={(e) => onChange("intlName", e.target.value)}
          />
        </Field>
      </div>
      <LegalEntityFiscalFields form={form} onChange={onChange} />
      {!isEdit && <LegalEntityHqFields form={form} onChange={onChange} />}
    </>
  )
}
