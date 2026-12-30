import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { SHIFT_COLOR_PRESETS } from "@/lib/people/time-attendance-helpers"

export interface ShiftFormState {
  code: string
  name: string
  startTime: string
  endTime: string
  breakMinutes: string
  expectedWorkMinutes: string
  crossesMidnight: boolean
  firstHalfEndTime: string
  secondHalfStartTime: string
  colorHex: string
}

export function ShiftTimingFields({
  form,
  isEdit,
  onPatch,
  onPatchTiming,
}: Readonly<{
  form: ShiftFormState
  isEdit: boolean
  onPatch: (p: Partial<ShiftFormState>) => void
  onPatchTiming: (p: Partial<ShiftFormState>) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_35c173445b")}</FieldLabel>
          <Input
            value={form.code}
            disabled={isEdit}
            required
            placeholder={tPeople("peopleUi.shiftsSchedules.shifts.codePlaceholder")}
            onChange={(e) => onPatch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_d145bb8309")}</FieldLabel>
          <Input
            value={form.name}
            required
            placeholder={tPeople("peopleUi.shiftsSchedules.shifts.namePlaceholder")}
            onChange={(e) => onPatch({ name: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{tPeople("people.text_0ba2ac13cb")}</FieldLabel>
          <Input
            type="time"
            required
            value={form.startTime}
            onChange={(e) => onPatchTiming({ startTime: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_3efdf83f35")}</FieldLabel>
          <Input
            type="time"
            required
            value={form.endTime}
            onChange={(e) => onPatchTiming({ endTime: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{tPeople("people.text_2986582c1e")}</FieldLabel>
          <Input
            type="number"
            min={0}
            value={form.breakMinutes}
            onChange={(e) => onPatchTiming({ breakMinutes: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_3621aed9f3")}</FieldLabel>
          <Input
            type="number"
            min={0}
            value={form.expectedWorkMinutes}
            onChange={(e) => onPatch({ expectedWorkMinutes: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{tPeople("people.text_ef1aa6ccac")}</FieldLabel>
          <Input
            type="time"
            value={form.firstHalfEndTime}
            onChange={(e) => onPatch({ firstHalfEndTime: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_1be02f4904")}</FieldLabel>
          <Input
            type="time"
            value={form.secondHalfStartTime}
            onChange={(e) => onPatch({ secondHalfStartTime: e.target.value })}
          />
        </Field>
      </div>
    </>
  )
}

export function ShiftAppearanceFields({
  crossesMidnight,
  colorHex,
  onPatch,
  onPatchTiming,
}: Readonly<{
  crossesMidnight: boolean
  colorHex: string
  onPatch: (p: Partial<ShiftFormState>) => void
  onPatchTiming: (p: Partial<ShiftFormState>) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
        <div>
          <div className="font-medium">{tPeople("people.text_76e9a765a7")}</div>
          <div className="text-xs text-muted-foreground">{tPeople("people.text_e17a5a2268")}</div>
        </div>
        <Switch
          checked={crossesMidnight}
          onCheckedChange={(v) => onPatchTiming({ crossesMidnight: v })}
        />
      </label>
      <Field>
        <FieldLabel>{tPeople("people.text_23da3efc82")}</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          {SHIFT_COLOR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-label={tPeople("peopleUi.shiftsSchedules.shifts.colorPresetAria", {
                color: preset,
              })}
              onClick={() => onPatch({ colorHex: preset })}
              className={cn(
                "size-7 rounded-full border-2 transition-transform",
                colorHex === preset ? "scale-110 border-foreground" : "border-transparent"
              )}
              style={{ backgroundColor: preset }}
            />
          ))}
          <Input
            value={colorHex}
            onChange={(e) => onPatch({ colorHex: e.target.value })}
            className="h-8 w-24 font-mono text-xs"
          />
        </div>
      </Field>
    </>
  )
}
