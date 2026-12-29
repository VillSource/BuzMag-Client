import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  onChange: <K extends keyof PositionFormState>(key: K, val: PositionFormState[K]) => void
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
            placeholder="THB"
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
          emptyOptionLabel="None"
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

export function PositionFormFields({
  form,
  isEdit,
  excludeSelfRefId,
  onChange,
}: Readonly<{
  form: PositionFormState
  isEdit: boolean
  excludeSelfRefId?: string
  onChange: <K extends keyof PositionFormState>(key: K, val: PositionFormState[K]) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
              onChange("orgUnitRefId", "")
              onChange("costCenterRefId", "")
              onChange("reportsToRefId", "")
              onChange("dottedLineRefId", "")
            }}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k8faac9ae5c", { defaultValue: "Organization unit *" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.orgUnitRefId}
            options={unitOptions.options}
            placeholder={_adminOrgT("organization.text.kf62625be73", {
              defaultValue: "Select org unit",
            })}
            onValueChange={(v) => onChange("orgUnitRefId", v)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k35c173445b", { defaultValue: "Code *" })}
          </FieldLabel>
          <Input
            value={form.code}
            placeholder="e.g. POS-ENG-01"
            onChange={(e) => onChange("code", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k9616975c7a", { defaultValue: "Title *" })}
          </FieldLabel>
          <Input
            value={form.title}
            placeholder="VP of Engineering"
            onChange={(e) => onChange("title", e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k366eae7e20", { defaultValue: "International title *" })}
          </FieldLabel>
          <Input
            value={form.intlTitle}
            placeholder="VP of Engineering"
            onChange={(e) => onChange("intlTitle", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kfb2deb4252", { defaultValue: "Job *" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.jobRefId}
            options={jobOptions.options}
            placeholder={_adminOrgT("organization.text.ka493bc5801", {
              defaultValue: "Select job",
            })}
            onValueChange={(v) => onChange("jobRefId", v)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {isEdit
              ? _adminOrgT("organization.text.k4031f899df", { defaultValue: "Job grade *" })
              : _adminOrgT("organization.text.k16a91be2ff", { defaultValue: "Job grade override" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.jobGradeRefId}
            options={gradeOptions.options}
            placeholder={
              isEdit
                ? _adminOrgT("organization.text.keccfaaabb4", { defaultValue: "Select job grade" })
                : _adminOrgT("organization.text.ka879470d4e", { defaultValue: "Inherit from job" })
            }
            emptyOptionValue={isEdit ? undefined : ""}
            emptyOptionLabel={isEdit ? undefined : "Inherit from job"}
            onValueChange={(v) => onChange("jobGradeRefId", v)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.kbed99b7ad3", {
              defaultValue: "Reports to (solid line)",
            })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.reportsToRefId}
            options={filteredManagers}
            placeholder={_adminOrgT("organization.text.k0b683f82f9", {
              defaultValue: "None (top-level)",
            })}
            emptyOptionValue=""
            emptyOptionLabel="None (top-level)"
            onValueChange={(v) => onChange("reportsToRefId", v)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k82de949b43", { defaultValue: "Dotted line manager" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.dottedLineRefId}
            options={filteredManagers}
            placeholder={_adminOrgT("organization.text.k6eef664840", { defaultValue: "None" })}
            emptyOptionValue=""
            emptyOptionLabel="None"
            onValueChange={(v) => onChange("dottedLineRefId", v)}
          />
        </Field>
      </div>
      <PositionExtraFields form={form} onChange={onChange} />
    </>
  )
}
