import * as React from "react"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  useOrgCostCenterFunctionTypes,
  useOrgCostCenterOptions,
  useOrgLegalEntityOptions,
  useOrgPositionLookupOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"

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

function CostCenterLinksFields({
  form,
  excludeParentRefId,
  onChange,
}: Readonly<{
  form: CostCenterFormState
  excludeParentRefId?: string
  onChange: FieldChange
}>) {
  const fnTypes = useOrgCostCenterFunctionTypes(true)
  const parentOptions = useOrgCostCenterOptions(form.legalEntityRefId, true)
  const unitOptions = useOrgUnitOptions(form.legalEntityRefId, true)
  const positionOptions = useOrgPositionLookupOptions(
    form.legalEntityRefId,
    true
  )
  const fnTypeOptions = React.useMemo(
    () =>
      fnTypes.items.map((ft) => ({
        value: ft.key,
        label: ft.displayName,
        description: ft.financialStatementLine,
        disable: false,
        metadata: {},
      })),
    [fnTypes.items]
  )

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Function type *</FieldLabel>
          <OrgLookupSelect value={form.functionType} options={fnTypeOptions} placeholder="Select accounting function" onValueChange={(v) => onChange("functionType", v)} />
        </Field>
        <Field>
          <FieldLabel>Parent cost center</FieldLabel>
          <OrgLookupSelect
            value={form.parentRefId}
            options={parentOptions.options.filter((o) => o.value !== excludeParentRefId)}
            placeholder="None (root)"
            emptyOptionValue=""
            emptyOptionLabel="None (root)"
            onValueChange={(v) => onChange("parentRefId", v)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Organization unit</FieldLabel>
          <OrgLookupSelect value={form.orgUnitRefId} options={unitOptions.options} placeholder="Unassigned" emptyOptionValue="" emptyOptionLabel="Unassigned" onValueChange={(v) => onChange("orgUnitRefId", v)} />
        </Field>
        <Field>
          <FieldLabel>Responsible position</FieldLabel>
          <OrgLookupSelect value={form.responsibleRefId} options={positionOptions.options} placeholder="Unassigned" emptyOptionValue="" emptyOptionLabel="Unassigned" onValueChange={(v) => onChange("responsibleRefId", v)} />
        </Field>
      </div>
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
  const leOptions = useOrgLegalEntityOptions(true)

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Legal entity *</FieldLabel>
          <OrgLookupSelect
            value={form.legalEntityRefId}
            options={leOptions.options}
            disabled={isEdit}
            placeholder="Select legal entity"
            onValueChange={(v) => {
              onChange("legalEntityRefId", v)
              onChange("parentRefId", "")
              onChange("orgUnitRefId", "")
              onChange("responsibleRefId", "")
            }}
          />
        </Field>
        <Field>
          <FieldLabel>Code *</FieldLabel>
          <Input value={form.code} placeholder="e.g. CC-1000" onChange={(e) => onChange("code", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Name *</FieldLabel>
          <Input value={form.name} placeholder="Cost center name" onChange={(e) => onChange("name", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>International name *</FieldLabel>
          <Input value={form.intlName} placeholder="International name" onChange={(e) => onChange("intlName", e.target.value)} />
        </Field>
      </div>
      <CostCenterLinksFields
        form={form}
        excludeParentRefId={excludeParentRefId}
        onChange={onChange}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Valid from</FieldLabel>
          <Input type="date" value={form.validFrom} onChange={(e) => onChange("validFrom", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Valid to</FieldLabel>
          <Input type="date" value={form.validTo} onChange={(e) => onChange("validTo", e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel>Description</FieldLabel>
        <Textarea rows={2} value={form.description} onChange={(e) => onChange("description", e.target.value)} />
      </Field>
    </>
  )
}
