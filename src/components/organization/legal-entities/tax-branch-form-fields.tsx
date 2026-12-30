import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export interface BranchFormState {
  branchCode: string
  name: string
  intlName: string
  taxSubId: string
  registeredDate: string
  rawAddress: string
  district: string
  province: string
  postalCode: string
  country: string
}

type BranchFieldChange = <K extends keyof BranchFormState>(key: K, val: BranchFormState[K]) => void

export function TaxBranchFields({
  form,
  isEdit,
  onChange,
}: Readonly<{
  form: BranchFormState
  isEdit: boolean
  onChange: BranchFieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k3a6c2fed24", { defaultValue: "Branch code *" })}
          </FieldLabel>
          <Input
            value={form.branchCode}
            disabled={isEdit}
            placeholder={_adminOrgT("orgUi.legalEntities.taxBranches.form.branchCodePlaceholder")}
            onChange={(e) => onChange("branchCode", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k4e8dcac4c6", { defaultValue: "Tax sub-ID" })}
          </FieldLabel>
          <Input
            value={form.taxSubId}
            placeholder={_adminOrgT("organization.text.k0c6c4102d4", { defaultValue: "Optional" })}
            onChange={(e) => onChange("taxSubId", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k8ee8feecf2", { defaultValue: "Branch name *" })}
          </FieldLabel>
          <Input value={form.name} onChange={(e) => onChange("name", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kdf411eb729", { defaultValue: "International name *" })}
          </FieldLabel>
          <Input value={form.intlName} onChange={(e) => onChange("intlName", e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k23d9eb0437", { defaultValue: "Registered date" })}
        </FieldLabel>
        <Input
          type="date"
          value={form.registeredDate}
          onChange={(e) => onChange("registeredDate", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kd70f93df5e", { defaultValue: "Address" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.rawAddress}
          onChange={(e) => onChange("rawAddress", e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kc0cb139cce", { defaultValue: "District" })}
          </FieldLabel>
          <Input value={form.district} onChange={(e) => onChange("district", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k79b18eda69", { defaultValue: "Province / State" })}
          </FieldLabel>
          <Input value={form.province} onChange={(e) => onChange("province", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kd7432cda8e", { defaultValue: "Postal code" })}
          </FieldLabel>
          <Input value={form.postalCode} onChange={(e) => onChange("postalCode", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kd523ebbd10", { defaultValue: "Country" })}
          </FieldLabel>
          <Input value={form.country} onChange={(e) => onChange("country", e.target.value)} />
        </Field>
      </div>
    </>
  )
}
