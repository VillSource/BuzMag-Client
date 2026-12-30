import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  useOrgCostCenterOptions,
  useOrgLegalEntityOptions,
  useOrgPositionLookupOptions,
  useOrgUnitOptions,
  useOrgUnitTypeOptions,
} from "@/hooks/use-org-lookups"

export interface OrgUnitFormState {
  code: string
  name: string
  intlName: string
  typeRefId: string
  legalEntityRefId: string
  parentRefId: string
  costCenterRefId: string
  managerRefId: string
  allowExternalManager: boolean
  description: string
}

type FieldChange = <K extends keyof OrgUnitFormState>(key: K, val: OrgUnitFormState[K]) => void
type LookupOptions = ReturnType<typeof useOrgUnitTypeOptions>["options"]

function OrgUnitIdentityFields({
  form,
  typeOptions,
  onChange,
}: Readonly<{
  form: OrgUnitFormState
  typeOptions: LookupOptions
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
            placeholder={_adminOrgT("orgUi.units.form.codePlaceholder")}
            onChange={(e) => onChange("code", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kbcf7864bb8", { defaultValue: "Unit type *" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.typeRefId}
            options={typeOptions}
            placeholder={_adminOrgT("organization.text.k3e33f59fde", {
              defaultValue: "Select unit type",
            })}
            onValueChange={(v) => onChange("typeRefId", v)}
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
            placeholder={_adminOrgT("organization.text.k8970a3d735", { defaultValue: "Unit name" })}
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
    </>
  )
}

function OrgUnitCreateOnlyFields({
  form,
  leOptions,
  parentOptions,
  managerOptions,
  onChange,
}: Readonly<{
  form: OrgUnitFormState
  leOptions: LookupOptions
  parentOptions: LookupOptions
  managerOptions: LookupOptions
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k8c859eff30", { defaultValue: "Legal entity" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.legalEntityRefId}
            options={leOptions}
            placeholder={_adminOrgT("organization.text.kbc067cd06d", {
              defaultValue: "Select legal entity",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.shared.none")}
            onValueChange={(v) => {
              onChange("legalEntityRefId", v)
              onChange("parentRefId", "")
              onChange("costCenterRefId", "")
            }}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kf4f4b582a2", { defaultValue: "Parent unit" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.parentRefId}
            options={parentOptions}
            placeholder={_adminOrgT("organization.text.k269359225a", {
              defaultValue: "Root unit (no parent)",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.units.form.rootUnitOption")}
            onValueChange={(v) => onChange("parentRefId", v)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kc82db935de", { defaultValue: "Manager position" })}
        </FieldLabel>
        <OrgLookupSelect
          value={form.managerRefId}
          options={managerOptions}
          placeholder={_adminOrgT("organization.text.k3075eb8293", {
            defaultValue: "Vacant (unassigned)",
          })}
          emptyOptionValue=""
          emptyOptionLabel={_adminOrgT("orgUi.units.form.vacantManagerOption")}
          onValueChange={(v) => onChange("managerRefId", v)}
        />
      </Field>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Checkbox
          checked={form.allowExternalManager}
          onCheckedChange={(c) => onChange("allowExternalManager", Boolean(c))}
        />
        {_adminOrgT("organization.text.k99a2f28e82", {
          defaultValue: "Allow manager position from another unit",
        })}
      </label>
    </>
  )
}

export function OrgUnitFormFields({
  form,
  isEdit,
  onChange,
}: Readonly<{
  form: OrgUnitFormState
  isEdit: boolean
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const leOptions = useOrgLegalEntityOptions(true)
  const typeOptions = useOrgUnitTypeOptions(true)
  const parentOptions = useOrgUnitOptions(form.legalEntityRefId, !isEdit)
  const ccOptions = useOrgCostCenterOptions(form.legalEntityRefId, true)
  const managerOptions = useOrgPositionLookupOptions(form.legalEntityRefId, !isEdit)

  return (
    <>
      <OrgUnitIdentityFields form={form} typeOptions={typeOptions.options} onChange={onChange} />
      {!isEdit && (
        <OrgUnitCreateOnlyFields
          form={form}
          leOptions={leOptions.options}
          parentOptions={parentOptions.options}
          managerOptions={managerOptions.options}
          onChange={onChange}
        />
      )}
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
