import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { DatePicker } from "@/components/shared/date-picker"
import { HolidayCalendarSelect } from "@/components/shared/holiday-calendar-select"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Field, FieldLabel } from "@/components/ui/field"

export interface AssignmentFormState {
  templateId: string | null
  effectiveFrom: string
  effectiveTo: string
  cycleAnchorDate: string
  holidayCalendarOverrideRefId: string | null
}

export interface AssignmentFormFieldsProps {
  form: AssignmentFormState
  error: string | null
  isRotating: boolean
  templateOptions: Array<{ value: string; label: string }>
  onPatch: (patch: Partial<AssignmentFormState>) => void
}

export function AssignmentFormFields({
  form,
  error,
  isRotating,
  templateOptions,
  onPatch,
}: Readonly<AssignmentFormFieldsProps>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>{tPeople("people.text_371461bfb0")}</FieldLabel>
        <LabeledSelect
          value={form.templateId}
          onValueChange={(v) => onPatch({ templateId: v })}
          options={templateOptions}
          placeholder={tPeople("people.text_413889a384")}
          ariaLabel={tPeople("people.text_99a00f3e7b")}
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_688c7112f7")}</FieldLabel>
          <DatePicker
            value={form.effectiveFrom}
            onChange={(v) => onPatch({ effectiveFrom: v })}
            clearable={false}
            ariaLabel={tPeople("people.text_3b43abd5f1")}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_36f150c296")}</FieldLabel>
          <DatePicker
            value={form.effectiveTo}
            onChange={(v) => onPatch({ effectiveTo: v })}
            placeholder={tPeople("people.text_2e0254c28e")}
            ariaLabel={tPeople("people.text_36f150c296")}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {isRotating
            ? tPeople("people.conditional.kd6fc628ed7")
            : tPeople("people.conditional.k19df6deb46")}
        </FieldLabel>
        <DatePicker
          value={form.cycleAnchorDate}
          onChange={(v) => onPatch({ cycleAnchorDate: v })}
          placeholder={tPeople("people.text_716e4e0a16")}
          ariaLabel={tPeople("people.text_6bba014254")}
          clearable={!isRotating}
        />
      </Field>
      <Field>
        <FieldLabel>{tPeople("people.text_cba6706cb5")}</FieldLabel>
        <HolidayCalendarSelect
          value={form.holidayCalendarOverrideRefId}
          onChange={(v) => onPatch({ holidayCalendarOverrideRefId: v })}
          placeholder={tPeople("people.text_99e8dfbe1e")}
          clearable
        />
      </Field>
    </>
  )
}
