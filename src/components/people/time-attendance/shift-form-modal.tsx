import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import type { CreateShiftDefinitionCommand } from "@/api/generated/types/CreateShiftDefinitionCommand"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { UpdateShiftDefinitionRequest } from "@/api/generated/types/UpdateShiftDefinitionRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  computeExpectedWorkMinutes,
  formatTimeShort,
  normalizeTimeForApi,
  SHIFT_COLOR_PRESETS,
} from "@/lib/people/time-attendance-helpers"

export interface ShiftFormModalProps {
  open: boolean
  shift: ShiftDefinitionDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateShiftDefinitionCommand) => Promise<unknown>
  onUpdate: (id: string, body: UpdateShiftDefinitionRequest) => Promise<unknown>
}

interface ShiftFormState {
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

function initialShiftState(shift: ShiftDefinitionDto | null): ShiftFormState {
  if (!shift) {
    return {
      code: "",
      name: "",
      startTime: "09:00",
      endTime: "18:00",
      breakMinutes: "60",
      expectedWorkMinutes: "480",
      crossesMidnight: false,
      firstHalfEndTime: "13:00",
      secondHalfStartTime: "14:00",
      colorHex: SHIFT_COLOR_PRESETS[0],
    }
  }
  return {
    code: shift.code,
    name: shift.name,
    startTime: formatTimeShort(shift.startTime),
    endTime: formatTimeShort(shift.endTime),
    breakMinutes: String(shift.breakMinutes),
    expectedWorkMinutes: String(shift.expectedWorkMinutes),
    crossesMidnight: shift.crossesMidnight,
    firstHalfEndTime: shift.firstHalfEndTime ? formatTimeShort(shift.firstHalfEndTime) : "",
    secondHalfStartTime: shift.secondHalfStartTime
      ? formatTimeShort(shift.secondHalfStartTime)
      : "",
    colorHex: shift.colorHex ?? SHIFT_COLOR_PRESETS[0],
  }
}

function buildShiftPayload(form: ShiftFormState): UpdateShiftDefinitionRequest {
  return {
    name: form.name.trim(),
    startTime: normalizeTimeForApi(form.startTime),
    endTime: normalizeTimeForApi(form.endTime),
    breakMinutes: Number(form.breakMinutes) || 0,
    expectedWorkMinutes: Number(form.expectedWorkMinutes) || 0,
    crossesMidnight: form.crossesMidnight,
    firstHalfEndTime: form.firstHalfEndTime ? normalizeTimeForApi(form.firstHalfEndTime) : null,
    secondHalfStartTime: form.secondHalfStartTime
      ? normalizeTimeForApi(form.secondHalfStartTime)
      : null,
    colorHex: form.colorHex || null,
  }
}

function ShiftFormBody({
  shift,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<ShiftFormModalProps, "open" | "isPending">>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(shift)
  const [form, setForm] = React.useState(() => initialShiftState(shift))
  const patch = (p: Partial<ShiftFormState>) => setForm((s) => ({ ...s, ...p }))

  const patchTiming = (p: Partial<ShiftFormState>) => {
    setForm((prev) => {
      const next = { ...prev, ...p }
      const overnight = p.crossesMidnight ?? next.endTime < next.startTime
      const expected = computeExpectedWorkMinutes(
        next.startTime,
        next.endTime,
        Number(next.breakMinutes) || 0,
        overnight
      )
      return {
        ...next,
        crossesMidnight: overnight,
        expectedWorkMinutes: String(expected),
      }
    })
  }

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.startTime || !form.endTime) return
    const payload = buildShiftPayload(form)
    try {
      if (shift) {
        await onUpdate(shift.refId, payload)
      } else if (form.code.trim()) {
        await onCreate({ code: form.code.trim().toUpperCase(), ...payload })
      }
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="shift-definition-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_35c173445b")}</FieldLabel>
          <Input
            value={form.code}
            disabled={isEdit}
            required
            placeholder={tPeople("peopleUi.shiftsSchedules.shifts.codePlaceholder")}
            onChange={(e) => patch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_d145bb8309")}</FieldLabel>
          <Input
            value={form.name}
            required
            placeholder={tPeople("peopleUi.shiftsSchedules.shifts.namePlaceholder")}
            onChange={(e) => patch({ name: e.target.value })}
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
            onChange={(e) => patchTiming({ startTime: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_3efdf83f35")}</FieldLabel>
          <Input
            type="time"
            required
            value={form.endTime}
            onChange={(e) => patchTiming({ endTime: e.target.value })}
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
            onChange={(e) => patchTiming({ breakMinutes: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_3621aed9f3")}</FieldLabel>
          <Input
            type="number"
            min={0}
            value={form.expectedWorkMinutes}
            onChange={(e) => patch({ expectedWorkMinutes: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{tPeople("people.text_ef1aa6ccac")}</FieldLabel>
          <Input
            type="time"
            value={form.firstHalfEndTime}
            onChange={(e) => patch({ firstHalfEndTime: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_1be02f4904")}</FieldLabel>
          <Input
            type="time"
            value={form.secondHalfStartTime}
            onChange={(e) => patch({ secondHalfStartTime: e.target.value })}
          />
        </Field>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
        <div>
          <div className="font-medium">{tPeople("people.text_76e9a765a7")}</div>
          <div className="text-xs text-muted-foreground">{tPeople("people.text_e17a5a2268")}</div>
        </div>
        <Switch
          checked={form.crossesMidnight}
          onCheckedChange={(v) => patchTiming({ crossesMidnight: v })}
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
              onClick={() => patch({ colorHex: preset })}
              className={cn(
                "size-7 rounded-full border-2 transition-transform",
                form.colorHex === preset ? "scale-110 border-foreground" : "border-transparent"
              )}
              style={{ backgroundColor: preset }}
            />
          ))}
          <Input
            value={form.colorHex}
            onChange={(e) => patch({ colorHex: e.target.value })}
            className="h-8 w-24 font-mono text-xs"
          />
        </div>
      </Field>
    </form>
  )
}

export function ShiftFormModal(props: Readonly<ShiftFormModalProps>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(props.shift)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        isEdit
          ? tPeople("people.conditional.kcb394ebef6")
          : tPeople("people.conditional.k20480fc682")
      }
      description={tPeople("people.text_85c4854ef7")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="shift-definition-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? tPeople("people.conditional.kb2f96afd2e")
              : tPeople("people.conditional.kfbba6b8a20")}
          </Button>
        </>
      }
    >
      {props.open && (
        <ShiftFormBody
          key={props.shift?.refId ?? "new"}
          shift={props.shift}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </OrgResponsiveModal>
  )
}
