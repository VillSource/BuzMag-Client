import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CostCenterFormState } from "@/components/organization/cost-centers/cost-center-form-fields"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  useOrgCostCenterFunctionTypes,
  useOrgCostCenterOptions,
  useOrgPositionLookupOptions,
  useOrgUnitOptions,
} from "@/hooks/use-org-lookups"

type FieldChange = <K extends keyof CostCenterFormState>(
  key: K,
  val: CostCenterFormState[K]
) => void

export function CostCenterLinksFields({
  form,
  excludeParentRefId,
  onChange,
}: Readonly<{
  form: CostCenterFormState
  excludeParentRefId?: string
  onChange: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const fnTypes = useOrgCostCenterFunctionTypes(true)
  const parentOptions = useOrgCostCenterOptions(form.legalEntityRefId, true)
  const unitOptions = useOrgUnitOptions(form.legalEntityRefId, true)
  const positionOptions = useOrgPositionLookupOptions(form.legalEntityRefId, true)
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
          <FieldLabel>
            {_adminOrgT("organization.text.kce9d7eca6b", { defaultValue: "Function type *" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.functionType}
            options={fnTypeOptions}
            placeholder={_adminOrgT("organization.text.k7712028212", {
              defaultValue: "Select accounting function",
            })}
            onValueChange={(v) => onChange("functionType", v)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k43009ba50d", { defaultValue: "Parent cost center" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.parentRefId}
            options={parentOptions.options.filter((o) => o.value !== excludeParentRefId)}
            placeholder={_adminOrgT("organization.text.k09c6ddb59e", {
              defaultValue: "None (root)",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.costCenters.form.parentNoneRoot")}
            onValueChange={(v) => onChange("parentRefId", v)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k1b5a3db481", { defaultValue: "Organization unit" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.orgUnitRefId}
            options={unitOptions.options}
            placeholder={_adminOrgT("organization.text.ke57016edce", {
              defaultValue: "Unassigned",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.shared.unassigned")}
            onValueChange={(v) => onChange("orgUnitRefId", v)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("organization.text.k49a61e637f", { defaultValue: "Responsible position" })}
          </FieldLabel>
          <OrgLookupSelect
            value={form.responsibleRefId}
            options={positionOptions.options}
            placeholder={_adminOrgT("organization.text.ke57016edce", {
              defaultValue: "Unassigned",
            })}
            emptyOptionValue=""
            emptyOptionLabel={_adminOrgT("orgUi.shared.unassigned")}
            onValueChange={(v) => onChange("responsibleRefId", v)}
          />
        </Field>
      </div>
    </>
  )
}
