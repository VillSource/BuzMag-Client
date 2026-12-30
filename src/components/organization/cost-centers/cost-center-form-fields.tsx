import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { CostCenterLinksFields } from "@/components/organization/cost-centers/cost-center-links-fields"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useOrgLegalEntityOptions } from "@/hooks/use-org-lookups"

export interface CostCenterFormState {
  legalEntityRefId: string
  code: string
  name: string
  intlName: string
  functionType: string
  parentRefId: string
  orgUnitRefId: string
  responsibleRefId: string
  validFrom: string
  validTo: string
  description: string
}

type FieldChange = <K extends keyof CostCenterFormState>(
  key: K,
  val: CostCenterFormState[K]
) => void

function CostCenterValidityFields({
  form,
  onChange,
}: Readonly<{
  form: CostCenterFormState
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k160fdedf5c", { defaultValue: "Valid from" })}
          </FieldLabel>
          <Input
            type="date"
            value={form.validFrom}
            onChange={(e) => onChange("validFrom", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k7fb0771854", { defaultValue: "Valid to" })}
          </FieldLabel>
          <Input
            type="date"
            value={form.validTo}
            onChange={(e) => onChange("validTo", e.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.description}
          onChange={(e) => onChange("description", e.target.value)}
        />
      </Field>
    </>
  )
}

export function CostCenterFormFields({
  form,
  isEdit,
  excludeParentRefId,
  onChange,
}: Readonly<{
  form: CostCenterFormState
  isEdit: boolean
  excludeParentRefId?: string
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const leOptions = useOrgLegalEntityOptions(true)

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kb5e057ee0c", { defaultValue: "Legal entity *" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.legalEntityRefId}
            options={leOptions.options}
            disabled={isEdit}
            placeholder={_adminOrgT("organization.text.kbc067cd06d", {
              defaultValue: "Select legal entity",
            })}
            onValueChange={(v) => {
              onChange("legalEntityRefId", v)
              onChange("parentRefId", "")
              onChange("orgUnitRefId", "")
              onChange("responsibleRefId", "")
            }}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k35c173445b", { defaultValue: "Code *" })}
          </FieldLabel>
          <Input
            value={form.code}
            placeholder={_adminOrgT("orgUi.costCenters.form.codePlaceholder")}
            onChange={(e) => onChange("code", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kd145bb8309", { defaultValue: "Name *" })}
          </FieldLabel>
          <Input
            value={form.name}
            placeholder={_adminOrgT("organization.text.k1c0d3c036f", {
              defaultValue: "Cost center name",
            })}
            onChange={(e) => onChange("name", e.target.value)}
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
      <CostCenterLinksFields
        form={form}
        excludeParentRefId={excludeParentRefId}
        onChange={onChange}
      />
      <CostCenterValidityFields form={form} onChange={onChange} />
    </>
  )
}
