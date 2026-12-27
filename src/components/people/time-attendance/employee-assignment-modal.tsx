import * as React from "react"
import type { AssignEmployeeScheduleCommand } from "@/api/generated/types/AssignEmployeeScheduleCommand"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import type { UpdateEmployeeScheduleAssignmentRequest } from "@/api/generated/types/UpdateEmployeeScheduleAssignmentRequest"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { DatePicker } from "@/components/shared/date-picker"
import { HolidayCalendarSelect } from "@/components/shared/holiday-calendar-select"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { useScheduleTemplateLookupOptions } from "@/hooks/use-time-attendance-options"
import { toIsoDateString } from "@/lib/people/time-attendance-helpers"

export interface EmployeeAssignmentModalProps {
  open: boolean
  employeeId: string
  assignment: EmployeeScheduleAssignmentDto | null
  templates: WorkScheduleTemplateSummaryDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: AssignEmployeeScheduleCommand) => Promise<unknown>
  onUpdate: (
    id: string,
    body: UpdateEmployeeScheduleAssignmentRequest
  ) => Promise<unknown>
}

function initialAssignmentState(
  assignment: EmployeeScheduleAssignmentDto | null,
  templates: WorkScheduleTemplateSummaryDto[]
) {
  if (!assignment) {
    return {
      templateId: templates[0]?.refId ?? null,
      effectiveFrom: toIsoDateString(new Date()),
      effectiveTo: "",
      cycleAnchorDate: "",
      holidayCalendarOverrideRefId: null as string | null,
    }
  }
  return {
    templateId: assignment.workScheduleTemplateRefId as string | null,
    effectiveFrom: assignment.effectiveFrom.slice(0, 10),
    effectiveTo: assignment.effectiveTo ? assignment.effectiveTo.slice(0, 10) : "",
    cycleAnchorDate: assignment.cycleAnchorDate ? assignment.cycleAnchorDate.slice(0, 10) : "",
    holidayCalendarOverrideRefId: assignment.holidayCalendarOverrideRefId,
  }
}

function validateAssignmentForm(
  form: { templateId: string | null; effectiveFrom: string; effectiveTo: string; cycleAnchorDate: string },
  employeeId: string,
  isRotating: boolean
): string | null {
  if (!form.templateId || !form.effectiveFrom || !employeeId) {
    return "Work schedule template and effective start date are required."
  }
  if (isRotating && !form.cycleAnchorDate) {
    return "Cycle anchor date is required for rotating cycle templates."
  }
  if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
    return "Effective To date must be on or after Effective From date."
  }
  return null
}

function EmployeeAssignmentFormBody({
  employeeId,
  assignment,
  templates,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<EmployeeAssignmentModalProps, "open" | "isPending">>) {
  const [form, setForm] = React.useState(() => initialAssignmentState(assignment, templates))
  const [error, setError] = React.useState<string | null>(null)
  const templateLookup = useScheduleTemplateLookupOptions({ isActive: true })
  const patch = (p: Partial<typeof form>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const selectedTemplateOpt = templateLookup.options.find(
    (o) => o.value === form.templateId
  )
  const isRotating =
    (selectedTemplateOpt?.metadata as Record<string, unknown> | undefined)
      ?.scheduleMode === "ROTATING_CYCLE"

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const validationErr = validateAssignmentForm(form, employeeId, isRotating)
    if (validationErr || !form.templateId) {
      setError(validationErr)
      return
    }
    const base = {
      workScheduleTemplateRefId: form.templateId,
      effectiveFrom: form.effectiveFrom,
      effectiveTo: form.effectiveTo || null,
      cycleAnchorDate: form.cycleAnchorDate || null,
      holidayCalendarOverrideRefId: form.holidayCalendarOverrideRefId,
    }
    try {
      if (assignment) await onUpdate(assignment.refId, base)
      else await onCreate({ employeeRefId: employeeId, ...base })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form id="employee-assignment-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>Work Schedule Template *</FieldLabel>
        <LabeledSelect
          value={form.templateId}
          onValueChange={(v) => patch({ templateId: v })}
          options={templateLookup.selectOptions}
          placeholder="Select schedule template..."
          ariaLabel="Work Schedule Template"
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Effective From *</FieldLabel>
          <DatePicker value={form.effectiveFrom} onChange={(v) => patch({ effectiveFrom: v })} clearable={false} ariaLabel="Effective From" />
        </Field>
        <Field>
          <FieldLabel>Effective To</FieldLabel>
          <DatePicker value={form.effectiveTo} onChange={(v) => patch({ effectiveTo: v })} placeholder="Ongoing" ariaLabel="Effective To" />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {isRotating
            ? "Cycle Anchor Date *"
            : "Cycle Anchor Date (for Rotating Cycle)"}
        </FieldLabel>
        <DatePicker value={form.cycleAnchorDate} onChange={(v) => patch({ cycleAnchorDate: v })} placeholder="Optional anchor date" ariaLabel="Cycle Anchor Date" clearable={!isRotating} />
      </Field>
      <Field>
        <FieldLabel>Holiday Calendar Override (optional)</FieldLabel>
        <HolidayCalendarSelect value={form.holidayCalendarOverrideRefId} onChange={(v) => patch({ holidayCalendarOverrideRefId: v })} placeholder="Inherit from Branch / Legal Entity" clearable />
      </Field>
    </form>
  )
}

export function EmployeeAssignmentModal(props: Readonly<EmployeeAssignmentModalProps>) {
  const isEdit = Boolean(props.assignment)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={isEdit ? "Edit Schedule Assignment" : "Assign Work Schedule"}
      description="Link a work schedule template and optional holiday calendar override"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="employee-assignment-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit ? "Save assignment" : "Assign schedule"}
          </Button>
        </>
      }
    >
      {props.open && (
        <EmployeeAssignmentFormBody
          key={props.assignment?.refId ?? "new"}
          employeeId={props.employeeId}
          assignment={props.assignment}
          templates={props.templates}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </OrgResponsiveModal>
  )
}
