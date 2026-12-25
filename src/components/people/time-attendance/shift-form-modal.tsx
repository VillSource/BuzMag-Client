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
    secondHalfStartTime: shift.secondHalfStartTime ? formatTimeShort(shift.secondHalfStartTime) : "",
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
    secondHalfStartTime: form.secondHalfStartTime ? normalizeTimeForApi(form.secondHalfStartTime) : null,
    colorHex: form.colorHex || null,
  }
}

function ShiftFormBody({
  shift,
  onOpenChange,
  onCreate,
  onUpdate,
}: Omit<ShiftFormModalProps, "open" | "isPending">) {
  const isEdit = Boolean(shift)
  const [form, setForm] = React.useState(() => initialShiftState(shift))
  const patch = (p: Partial<ShiftFormState>) => setForm((s) => ({ ...s, ...p }))

  const patchTiming = (p: Partial<ShiftFormState>) => {
    setForm((prev) => {
      const next = { ...prev, ...p }
      const overnight =
        p.crossesMidnight !== undefined
          ? p.crossesMidnight
          : next.endTime < next.startTime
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

  const handleSubmit = async (e: React.FormEvent) => {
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
    <form id="shift-definition-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field><FieldLabel>Code *</FieldLabel><Input value={form.code} disabled={isEdit} required placeholder="DAY-09" onChange={(e) => patch({ code: e.target.value })} /></Field>
        <Field><FieldLabel>Name *</FieldLabel><Input value={form.name} required placeholder="Standard Day Shift" onChange={(e) => patch({ name: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field><FieldLabel>Start Time *</FieldLabel><Input type="time" required value={form.startTime} onChange={(e) => patchTiming({ startTime: e.target.value })} /></Field>
        <Field><FieldLabel>End Time *</FieldLabel><Input type="time" required value={form.endTime} onChange={(e) => patchTiming({ endTime: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field><FieldLabel>Break (minutes)</FieldLabel><Input type="number" min={0} value={form.breakMinutes} onChange={(e) => patchTiming({ breakMinutes: e.target.value })} /></Field>
        <Field><FieldLabel>Expected Work (minutes)</FieldLabel><Input type="number" min={0} value={form.expectedWorkMinutes} onChange={(e) => patch({ expectedWorkMinutes: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field><FieldLabel>1st Half End Time</FieldLabel><Input type="time" value={form.firstHalfEndTime} onChange={(e) => patch({ firstHalfEndTime: e.target.value })} /></Field>
        <Field><FieldLabel>2nd Half Start Time</FieldLabel><Input type="time" value={form.secondHalfStartTime} onChange={(e) => patch({ secondHalfStartTime: e.target.value })} /></Field>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
        <div>
          <div className="font-medium">Crosses midnight</div>
          <div className="text-xs text-muted-foreground">Shift ends on the following calendar day (+1d)</div>
        </div>
        <Switch checked={form.crossesMidnight} onCheckedChange={(v) => patchTiming({ crossesMidnight: v })} />
      </label>
      <Field>
        <FieldLabel>Badge Color</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          {SHIFT_COLOR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-label={`Color ${preset}`}
              onClick={() => patch({ colorHex: preset })}
              className={cn("size-7 rounded-full border-2 transition-transform", form.colorHex === preset ? "scale-110 border-foreground" : "border-transparent")}
              style={{ backgroundColor: preset }}
            />
          ))}
          <Input value={form.colorHex} onChange={(e) => patch({ colorHex: e.target.value })} className="h-8 w-24 font-mono text-xs" />
        </div>
      </Field>
    </form>
  )
}

export function ShiftFormModal(props: ShiftFormModalProps) {
  const isEdit = Boolean(props.shift)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={isEdit ? "Edit Shift Definition" : "New Shift Definition"}
      description="Configure shift timing, break duration, half-day split, and color"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="shift-definition-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit ? "Save shift" : "Create shift"}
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
