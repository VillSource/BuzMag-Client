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

type FieldChange = <K extends keyof OrgUnitFormState>(
  key: K,
  val: OrgUnitFormState[K]
) => void

export function OrgUnitFormFields({
  form,
  isEdit,
  onChange,
}: Readonly<{
  form: OrgUnitFormState
  isEdit: boolean
  onChange: FieldChange
}>) {
  const leOptions = useOrgLegalEntityOptions(true)
  const typeOptions = useOrgUnitTypeOptions(true)
  const parentOptions = useOrgUnitOptions(form.legalEntityRefId, !isEdit)
  const ccOptions = useOrgCostCenterOptions(form.legalEntityRefId, true)
  const managerOptions = useOrgPositionLookupOptions(
    form.legalEntityRefId,
    !isEdit
  )

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Code *</FieldLabel>
          <Input value={form.code} placeholder="e.g. ENG-CORE" onChange={(e) => onChange("code", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Unit type *</FieldLabel>
          <OrgLookupSelect value={form.typeRefId} options={typeOptions.options} placeholder="Select unit type" onValueChange={(v) => onChange("typeRefId", v)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Name *</FieldLabel>
          <Input value={form.name} placeholder="Unit name" onChange={(e) => onChange("name", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>International name *</FieldLabel>
          <Input value={form.intlName} placeholder="International name" onChange={(e) => onChange("intlName", e.target.value)} />
        </Field>
      </div>
      {!isEdit && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel>Legal entity</FieldLabel>
            <OrgLookupSelect
              value={form.legalEntityRefId}
              options={leOptions.options}
              placeholder="Select legal entity"
              emptyOptionValue=""
              emptyOptionLabel="None"
              onValueChange={(v) => {
                onChange("legalEntityRefId", v)
                onChange("parentRefId", "")
                onChange("costCenterRefId", "")
              }}
            />
          </Field>
          <Field>
            <FieldLabel>Parent unit</FieldLabel>
            <OrgLookupSelect value={form.parentRefId} options={parentOptions.options} placeholder="Root unit (no parent)" emptyOptionValue="" emptyOptionLabel="Root unit (no parent)" onValueChange={(v) => onChange("parentRefId", v)} />
          </Field>
        </div>
      )}
      <Field>
        <FieldLabel>Cost center</FieldLabel>
        <OrgLookupSelect value={form.costCenterRefId} options={ccOptions.options} placeholder="None" emptyOptionValue="" emptyOptionLabel="None" onValueChange={(v) => onChange("costCenterRefId", v)} />
      </Field>
      {!isEdit && (
        <>
          <Field>
            <FieldLabel>Manager position</FieldLabel>
            <OrgLookupSelect value={form.managerRefId} options={managerOptions.options} placeholder="Vacant (unassigned)" emptyOptionValue="" emptyOptionLabel="Vacant (unassigned)" onValueChange={(v) => onChange("managerRefId", v)} />
          </Field>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Checkbox checked={form.allowExternalManager} onCheckedChange={(c) => onChange("allowExternalManager", Boolean(c))} />
            Allow manager position from another unit
          </label>
        </>
      )}
      <Field>
        <FieldLabel>Description</FieldLabel>
        <Textarea rows={2} value={form.description} onChange={(e) => onChange("description", e.target.value)} />
      </Field>
    </>
  )
}
