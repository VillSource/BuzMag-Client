import * as React from "react"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  useOrgCostCenterOptions,
  useOrgJobGradeOptions,
  useOrgJobOptions,
  useOrgLegalEntityOptions,
  useOrgPositionLookupOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"

export interface PositionFormState {
  legalEntityRefId: string
  orgUnitRefId: string
  jobRefId: string
  jobGradeRefId: string
  code: string
  title: string
  intlTitle: string
  costCenterRefId: string
  reportsToRefId: string
  dottedLineRefId: string
  headcount: string
  approvalLimit: string
  approvalCurrency: string
  isLeadership: boolean
  validFrom: string
  validTo: string
  description: string
}

function PositionExtraFields({
  form,
  onChange,
}: Readonly<{
  form: PositionFormState
  onChange: <K extends keyof PositionFormState>(
    key: K,
    val: PositionFormState[K]
  ) => void
}>) {
  const ccOptions = useOrgCostCenterOptions(form.legalEntityRefId, true)

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>Headcount</FieldLabel>
          <Input type="number" min={1} value={form.headcount} onChange={(e) => onChange("headcount", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Approval limit</FieldLabel>
          <Input type="number" min={0} step="any" value={form.approvalLimit} placeholder="Optional" onChange={(e) => onChange("approvalLimit", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Approval currency</FieldLabel>
          <Input value={form.approvalCurrency} placeholder="THB" onChange={(e) => onChange("approvalCurrency", e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel>Cost center</FieldLabel>
        <OrgLookupSelect value={form.costCenterRefId} options={ccOptions.options} placeholder="None" emptyOptionValue="" emptyOptionLabel="None" onValueChange={(v) => onChange("costCenterRefId", v)} />
      </Field>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Checkbox checked={form.isLeadership} onCheckedChange={(c) => onChange("isLeadership", Boolean(c))} />
        Leadership / managerial seat
      </label>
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

export function PositionFormFields({
  form,
  isEdit,
  excludeSelfRefId,
  onChange,
}: Readonly<{
  form: PositionFormState
  isEdit: boolean
  excludeSelfRefId?: string
  onChange: <K extends keyof PositionFormState>(
    key: K,
    val: PositionFormState[K]
  ) => void
}>) {
  const leOptions = useOrgLegalEntityOptions(true)
  const unitOptions = useOrgUnitOptions(form.legalEntityRefId, true)
  const jobOptions = useOrgJobOptions(true)
  const gradeOptions = useOrgJobGradeOptions(true)
  const managerOptions = useOrgPositionLookupOptions(form.legalEntityRefId, true)

  const filteredManagers = React.useMemo(
    () => managerOptions.options.filter((o) => o.value !== excludeSelfRefId),
    [excludeSelfRefId, managerOptions.options]
  )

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
              onChange("orgUnitRefId", "")
              onChange("costCenterRefId", "")
              onChange("reportsToRefId", "")
              onChange("dottedLineRefId", "")
            }}
          />
        </Field>
        <Field>
          <FieldLabel>Organization unit *</FieldLabel>
          <OrgLookupSelect value={form.orgUnitRefId} options={unitOptions.options} placeholder="Select org unit" onValueChange={(v) => onChange("orgUnitRefId", v)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>Code *</FieldLabel>
          <Input value={form.code} placeholder="e.g. POS-ENG-01" onChange={(e) => onChange("code", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Title *</FieldLabel>
          <Input value={form.title} placeholder="VP of Engineering" onChange={(e) => onChange("title", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>International title *</FieldLabel>
          <Input value={form.intlTitle} placeholder="VP of Engineering" onChange={(e) => onChange("intlTitle", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Job *</FieldLabel>
          <OrgLookupSelect value={form.jobRefId} options={jobOptions.options} placeholder="Select job" onValueChange={(v) => onChange("jobRefId", v)} />
        </Field>
        <Field>
          <FieldLabel>{isEdit ? "Job grade *" : "Job grade override"}</FieldLabel>
          <OrgLookupSelect
            value={form.jobGradeRefId}
            options={gradeOptions.options}
            placeholder={isEdit ? "Select job grade" : "Inherit from job"}
            emptyOptionValue={isEdit ? undefined : ""}
            emptyOptionLabel={isEdit ? undefined : "Inherit from job"}
            onValueChange={(v) => onChange("jobGradeRefId", v)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Reports to (solid line)</FieldLabel>
          <OrgLookupSelect value={form.reportsToRefId} options={filteredManagers} placeholder="None (top-level)" emptyOptionValue="" emptyOptionLabel="None (top-level)" onValueChange={(v) => onChange("reportsToRefId", v)} />
        </Field>
        <Field>
          <FieldLabel>Dotted line manager</FieldLabel>
          <OrgLookupSelect value={form.dottedLineRefId} options={filteredManagers} placeholder="None" emptyOptionValue="" emptyOptionLabel="None" onValueChange={(v) => onChange("dottedLineRefId", v)} />
        </Field>
      </div>
      <PositionExtraFields form={form} onChange={onChange} />
    </>
  )
}
