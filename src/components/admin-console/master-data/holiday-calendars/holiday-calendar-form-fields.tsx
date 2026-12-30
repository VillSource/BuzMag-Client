import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

export interface CalFormState {
  code: string
  name: string
  internationalName: string
  countryCode: string | null
  description: string
  isSystemTemplate: boolean
  isActive: boolean
}

function CreateCalendarToggles({
  isSystemTemplate,
  isActive,
  patch,
}: Readonly<{
  isSystemTemplate: boolean
  isActive: boolean
  patch: (p: Partial<CalFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col gap-2.5 rounded-lg border p-3">
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>
          {_adminOrgT("adminConsole.text.k2d6b749c71", {
            defaultValue: "System template calendar",
          })}
        </span>
        <Switch
          checked={isSystemTemplate}
          onCheckedChange={(v) => patch({ isSystemTemplate: v })}
        />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>
          {_adminOrgT("adminConsole.text.ka314d668b9", { defaultValue: "Active immediately" })}
        </span>
        <Switch checked={isActive} onCheckedChange={(v) => patch({ isActive: v })} />
      </label>
    </div>
  )
}

export function HolidayCalendarFormFields({
  form,
  isEdit,
  patch,
}: Readonly<{
  form: CalFormState
  isEdit: boolean
  patch: (p: Partial<CalFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k35c173445b", { defaultValue: "Code *" })}
          </FieldLabel>
          <Input
            value={form.code}
            disabled={isEdit}
            required
            placeholder={_adminOrgT("adminUi.masterData.holidayCalendars.form.codePlaceholder")}
            onChange={(e) => patch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k0f96626285", { defaultValue: "Country *" })}
          </FieldLabel>
          <MasterDataLookupSelect
            lookupKey="countries"
            value={form.countryCode}
            onChange={(v) => patch({ countryCode: v })}
            placeholder={_adminOrgT("adminConsole.text.k0c1d0f4ee6", {
              defaultValue: "Select country...",
            })}
            ariaLabel={_adminOrgT("adminUi.masterData.holidayCalendars.form.countryAria")}
            clearable={false}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input
          value={form.name}
          required
          placeholder={_adminOrgT("adminUi.masterData.holidayCalendars.form.namePlaceholder")}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </FieldLabel>
        <Input
          value={form.internationalName}
          required
          placeholder={_adminOrgT("adminUi.masterData.holidayCalendars.form.intlNamePlaceholder")}
          onChange={(e) => patch({ internationalName: e.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.k55f8ebc805", { defaultValue: "Description" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.description}
          placeholder={_adminOrgT("adminConsole.text.kba40661c4f", {
            defaultValue: "Optional notes...",
          })}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </Field>
      {!isEdit && (
        <CreateCalendarToggles
          isSystemTemplate={form.isSystemTemplate}
          isActive={form.isActive}
          patch={patch}
        />
      )}
    </>
  )
}
