import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { DatePicker } from "@/components/shared/date-picker"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

export interface EntryState {
  holidayDate: string
  name: string
  internationalName: string
  holidayType: string
  substituteForDate: string
  isPaidByDefault: boolean
}

function PaidHolidayToggle({
  checked,
  onCheckedChange,
}: Readonly<{
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
      <div>
        <div className="font-medium">
          {_adminOrgT("adminConsole.text.kd26d33bfc2", {
            defaultValue: "Paid holiday by default",
          })}
        </div>
        <div className="text-xs text-muted-foreground">
          {_adminOrgT("adminConsole.text.k63339ab0e6", {
            defaultValue: "Employees observe this holiday as paid time off",
          })}
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  )
}

export function HolidayEntryFields({
  form,
  defaultYear,
  holidayTypeOptions,
  patch,
}: Readonly<{
  form: EntryState
  defaultYear?: number
  holidayTypeOptions: { value: string; label: string }[]
  patch: (p: Partial<EntryState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k58d5386464", { defaultValue: "Holiday Date *" })}
          </FieldLabel>
          <DatePicker
            value={form.holidayDate}
            onChange={(v) => patch({ holidayDate: v })}
            placeholder={_adminOrgT("adminConsole.text.k2ecf439126", {
              defaultValue: "Pick holiday date",
            })}
            ariaLabel={_adminOrgT("adminUi.masterData.holidayCalendars.entryForm.dateAria")}
            clearable={false}
            defaultMonthYear={defaultYear}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.kb71a6a0eb9", { defaultValue: "Holiday Type *" })}
          </FieldLabel>
          <LabeledSelect
            value={form.holidayType}
            onValueChange={(v) => v && patch({ holidayType: v })}
            options={holidayTypeOptions}
            ariaLabel={_adminOrgT("adminUi.masterData.holidayCalendars.entryForm.typeAria")}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input
          required
          value={form.name}
          placeholder={_adminOrgT("adminUi.masterData.holidayCalendars.entryForm.namePlaceholder")}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.k48abb31be5", { defaultValue: "International Name" })}
        </FieldLabel>
        <Input
          value={form.internationalName}
          placeholder={_adminOrgT(
            "adminUi.masterData.holidayCalendars.entryForm.intlNamePlaceholder"
          )}
          onChange={(e) => patch({ internationalName: e.target.value })}
        />
      </Field>
      {form.holidayType === "SUBSTITUTE" && (
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k82b304a3dd", { defaultValue: "Substitute For Date" })}
          </FieldLabel>
          <DatePicker
            value={form.substituteForDate}
            onChange={(v) => patch({ substituteForDate: v })}
            placeholder={_adminOrgT("adminConsole.text.k065ba39077", {
              defaultValue: "Original holiday date",
            })}
            ariaLabel={_adminOrgT(
              "adminUi.masterData.holidayCalendars.entryForm.substituteDateAria"
            )}
            defaultMonthYear={defaultYear}
          />
        </Field>
      )}
      <PaidHolidayToggle
        checked={form.isPaidByDefault}
        onCheckedChange={(v) => patch({ isPaidByDefault: v })}
      />
    </>
  )
}
