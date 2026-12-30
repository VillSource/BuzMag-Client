import { useTranslation } from "react-i18next"
import i18n from "@/lib/i18n"
import * as React from "react"
import { SaveIcon } from "lucide-react"
import type { PatternDayInput } from "@/api/generated/types/PatternDayInput"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { WorkScheduleTemplateDto } from "@/api/generated/types/WorkScheduleTemplateDto"
import { LabeledSelect, type LabeledSelectOption } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { useShiftLookupOptions } from "@/hooks/use-time-attendance-options"
import { FIXED_WEEKLY_DAYS } from "@/lib/people/time-attendance-helpers"

export interface SchedulePatternBuilderProps {
  template: WorkScheduleTemplateDto
  shifts: ShiftDefinitionDto[]
  isSaving: boolean
  onSave: (patternDays: PatternDayInput[]) => Promise<unknown>
}

interface EditablePatternDay {
  dayIndex: number
  label: string
  isWeeklyOff: boolean
  shiftDefinitionRefId: string | null
}

function buildInitialDays(template: WorkScheduleTemplateDto): EditablePatternDay[] {
  const byIndex = new Map(template.patternDays.map((d) => [Number(d.dayIndex), d]))

  if (template.scheduleMode === "FIXED_WEEKLY") {
    return FIXED_WEEKLY_DAYS.map(({ dayIndex, label }) => {
      const existing = byIndex.get(dayIndex)
      const defaultOff = dayIndex === 0 || dayIndex === 6
      return {
        dayIndex,
        label,
        isWeeklyOff: existing ? existing.isWeeklyOff : defaultOff,
        shiftDefinitionRefId: existing?.shiftDefinitionRefId ?? null,
      }
    })
  }

  const count = Math.max(1, Number(template.cycleLengthDays ?? 7))
  const startsAtZero = template.patternDays.some((d) => Number(d.dayIndex) === 0)
  return Array.from({ length: count }, (_, idx) => {
    const dayIndex = startsAtZero ? idx : idx + 1
    const existing = byIndex.get(dayIndex)
    return {
      dayIndex,
      label: i18n.t("peopleUi.shiftsSchedules.schedules.cycleDayLabel", { day: idx + 1 }),
      isWeeklyOff: existing?.isWeeklyOff ?? false,
      shiftDefinitionRefId: existing?.shiftDefinitionRefId ?? null,
    }
  })
}

function PatternDayRow({
  day,
  shiftOptions,
  defaultShiftId,
  onUpdate,
}: Readonly<{
  day: EditablePatternDay
  shiftOptions: LabeledSelectOption[]
  defaultShiftId: string | null
  onUpdate: (patch: Partial<EditablePatternDay>) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
      <div className="min-w-28 text-sm font-medium">{day.label}</div>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Switch
          checked={day.isWeeklyOff}
          onCheckedChange={(checked) =>
            onUpdate({
              isWeeklyOff: checked,
              shiftDefinitionRefId: checked ? null : (day.shiftDefinitionRefId ?? defaultShiftId),
            })
          }
        />
        <span>{tPeople("people.text_cb89ac3ade")}</span>
      </label>
      <div className="min-w-44 flex-1 sm:max-w-60">
        {day.isWeeklyOff ? (
          <span className="text-xs text-muted-foreground italic">
            {tPeople("people.text_35e8da60c8")}
          </span>
        ) : (
          <LabeledSelect
            value={day.shiftDefinitionRefId}
            onValueChange={(v) => onUpdate({ shiftDefinitionRefId: v })}
            options={shiftOptions}
            placeholder={tPeople("people.text_3b9e2c2bfc")}
            ariaLabel={tPeople("peopleUi.shiftsSchedules.schedules.shiftForDayAria", {
              day: day.label,
            })}
            triggerClassName="h-8 text-xs"
          />
        )}
      </div>
    </div>
  )
}

export function SchedulePatternBuilder({
  template,
  shifts,
  isSaving,
  onSave,
}: Readonly<SchedulePatternBuilderProps>) {
  const { t: tPeople } = useTranslation()

  const [days, setDays] = React.useState<EditablePatternDay[]>(() => buildInitialDays(template))
  const [error, setError] = React.useState<string | null>(null)

  const shiftLookup = useShiftLookupOptions({ isActive: true })
  const shiftOptions = shiftLookup.selectOptions

  if (template.scheduleMode === "ROSTER_ONLY") {
    return (
      <div className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
        {tPeople("people.text_89f133ae32")} <strong>{tPeople("people.text_0b2713bb63")}</strong>{" "}
        {tPeople("people.text_3d681bbd2a")}
      </div>
    )
  }

  const updateDay = (dayIndex: number, patch: Partial<EditablePatternDay>) => {
    setError(null)
    setDays((prev) => prev.map((d) => (d.dayIndex === dayIndex ? { ...d, ...patch } : d)))
  }

  const handleSave = () => {
    const missing = days.find((d) => !d.isWeeklyOff && !d.shiftDefinitionRefId)
    if (missing) {
      setError(
        tPeople("peopleUi.shiftsSchedules.schedules.validationMissingShift", {
          day: missing.label,
        })
      )
      return
    }
    void onSave(
      days.map((d) => ({
        dayIndex: d.dayIndex,
        isWeeklyOff: d.isWeeklyOff,
        shiftDefinitionRefId: d.isWeeklyOff ? null : d.shiftDefinitionRefId,
      }))
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{tPeople("people.text_0ccdb2f672")}</h3>
          <p className="text-xs text-muted-foreground">{tPeople("people.text_7ae2fa3f21")}</p>
        </div>
        <Button size="sm" disabled={isSaving} onClick={handleSave}>
          {isSaving ? <Spinner className="size-3.5" /> : <SaveIcon />}
          {tPeople("people.text_1bed8bd10b")}
        </Button>
      </div>
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <div className="divide-y rounded-lg border">
        {days.map((day) => (
          <PatternDayRow
            key={day.dayIndex}
            day={day}
            shiftOptions={shiftOptions}
            defaultShiftId={shifts[0]?.refId ?? null}
            onUpdate={(p) => updateDay(day.dayIndex, p)}
          />
        ))}
      </div>
    </div>
  )
}
