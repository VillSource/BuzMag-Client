import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { PositionFormState } from "@/components/organization/positions/position-form-fields"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useOrgCostCenterOptions } from "@/hooks/use-org-lookups"

type PositionFieldChange = <K extends keyof PositionFormState>(
  key: K,
  val: PositionFormState[K]
) => void

function PositionValidityFields({
  form,
  onChange,
}: Readonly<{
  form: PositionFormState
  onChange: PositionFieldChange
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

export function PositionExtraFields({
  form,
  onChange,
}: Readonly<{
  form: PositionFormState
  onChange: PositionFieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const ccOptions = useOrgCostCenterOptions(form.legalEntityRefId, true)

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k69f0dd6e7a", { defaultValue: "Headcount" })}
          </FieldLabel>
          <Input
            type="number"
            min={1}
            value={form.headcount}
            onChange={(e) => onChange("headcount", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k5ac0fbad51", { defaultValue: "Approval limit" })}
          </FieldLabel>
          <Input
            type="number"
            min={0}
            step="any"
            value={form.approvalLimit}
            placeholder={_adminOrgT("organization.text.k0c6c4102d4", { defaultValue: "Optional" })}
            onChange={(e) => onChange("approvalLimit", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k3f67258ac6", { defaultValue: "Approval currency" })}
          </FieldLabel>
          <Input
            value={form.approvalCurrency}
            placeholder={_adminOrgT("orgUi.shared.currencyPlaceholder")}
            onChange={(e) => onChange("approvalCurrency", e.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kbe3122e51f", { defaultValue: "Cost center" })}
        </FieldLabel>
        <OrgLookupSelect
          value={form.costCenterRefId}
          options={ccOptions.options}
          placeholder={_adminOrgT("organization.text.k6eef664840", { defaultValue: "None" })}
          emptyOptionValue=""
          emptyOptionLabel={_adminOrgT("orgUi.shared.none")}
          onValueChange={(v) => onChange("costCenterRefId", v)}
        />
      </Field>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Checkbox
          checked={form.isLeadership}
          onCheckedChange={(c) => onChange("isLeadership", Boolean(c))}
        />
        {_adminOrgT("organization.text.kd99aa65f06", {
          defaultValue: "Leadership / managerial seat",
        })}
      </label>
      <PositionValidityFields form={form} onChange={onChange} />
    </>
  )
}
