import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useOrgJobLevelCategories } from "@/hooks/use-org-lookups"

export interface GradeFormState {
  code: string
  name: string
  intlName: string
  rankOrder: string
  category: string
  description: string
}

type FieldChange = <K extends keyof GradeFormState>(key: K, val: GradeFormState[K]) => void

function toCategoryOptions(items: Array<{ key: string; displayName: string }>) {
  return items.map((c) => ({
    value: c.key,
    label: c.displayName,
    description: null,
    disable: false,
    metadata: {},
  }))
}

function GradeCodeAndRank({
  form,
  setField,
}: Readonly<{
  form: GradeFormState
  setField: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k35c173445b", { defaultValue: "Code *" })}
        </FieldLabel>
        <Input
          value={form.code}
          placeholder={_adminOrgT("orgUi.jobGrades.form.codePlaceholder")}
          onChange={(e) => setField("code", e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k9887605ff6", { defaultValue: "Rank order *" })}
        </FieldLabel>
        <Input
          type="number"
          min={0}
          value={form.rankOrder}
          onChange={(e) => setField("rankOrder", e.target.value)}
        />
      </Field>
    </div>
  )
}

export function JobGradeFormFields({
  form,
  setField,
}: Readonly<{
  form: GradeFormState
  setField: FieldChange
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const categories = useOrgJobLevelCategories(true)
  const categoryOptions = React.useMemo(
    () => toCategoryOptions(categories.items),
    [categories.items]
  )

  return (
    <>
      <GradeCodeAndRank form={form} setField={setField} />
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input value={form.name} onChange={(e) => setField("name", e.target.value)} />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kdf411eb729", { defaultValue: "International name *" })}
        </FieldLabel>
        <Input value={form.intlName} onChange={(e) => setField("intlName", e.target.value)} />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kef5b5f0435", { defaultValue: "Level category" })}
        </FieldLabel>
        <OrgLookupSelect
          value={form.category}
          options={categoryOptions}
          placeholder={_adminOrgT("organization.text.k6eef664840", { defaultValue: "None" })}
          emptyOptionValue=""
          emptyOptionLabel={_adminOrgT("orgUi.shared.none")}
          onValueChange={(v) => setField("category", v)}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.description}
          onChange={(e) => setField("description", e.target.value)}
        />
      </Field>
    </>
  )
}
