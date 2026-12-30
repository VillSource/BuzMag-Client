import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateShiftDefinitionCommand } from "@/api/generated/types/CreateShiftDefinitionCommand"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { UpdateShiftDefinitionRequest } from "@/api/generated/types/UpdateShiftDefinitionRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import {
  ShiftAppearanceFields,
  ShiftTimingFields,
  type ShiftFormState,
} from "@/components/people/time-attendance/shift-form-fields"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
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
      <ShiftTimingFields form={form} isEdit={isEdit} onPatch={patch} onPatchTiming={patchTiming} />
      <ShiftAppearanceFields
        crossesMidnight={form.crossesMidnight}
        colorHex={form.colorHex}
        onPatch={patch}
        onPatchTiming={patchTiming}
      />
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
