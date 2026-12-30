import { useTranslation } from "react-i18next"
import i18n from "@/lib/i18n"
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
  onUpdate: (id: string, body: UpdateEmployeeScheduleAssignmentRequest) => Promise<unknown>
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
  form: {
    templateId: string | null
    effectiveFrom: string
    effectiveTo: string
    cycleAnchorDate: string
  },
  employeeId: string,
  isRotating: boolean
): string | null {
  if (!form.templateId || !form.effectiveFrom || !employeeId) {
    return i18n.t("peopleUi.roster.assignments.validationTemplateAndStartRequired")
  }
  if (isRotating && !form.cycleAnchorDate) {
    return i18n.t("peopleUi.roster.assignments.validationAnchorRequired")
  }
  if (form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
    return i18n.t("peopleUi.roster.assignments.validationEndBeforeStart")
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
  const { t: tPeople } = useTranslation()

  const [form, setForm] = React.useState(() => initialAssignmentState(assignment, templates))
  const [error, setError] = React.useState<string | null>(null)
  const templateLookup = useScheduleTemplateLookupOptions({ isActive: true })
  const patch = (p: Partial<typeof form>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const selectedTemplateOpt = templateLookup.options.find((o) => o.value === form.templateId)
  const isRotating =
    (selectedTemplateOpt?.metadata as Record<string, unknown> | undefined)?.scheduleMode ===
    "ROTATING_CYCLE"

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
    <form
      id="employee-assignment-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>{tPeople("people.text_371461bfb0")}</FieldLabel>
        <LabeledSelect
          value={form.templateId}
          onValueChange={(v) => patch({ templateId: v })}
          options={templateLookup.selectOptions}
          placeholder={tPeople("people.text_413889a384")}
          ariaLabel={tPeople("people.text_99a00f3e7b")}
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_688c7112f7")}</FieldLabel>
          <DatePicker
            value={form.effectiveFrom}
            onChange={(v) => patch({ effectiveFrom: v })}
            clearable={false}
            ariaLabel={tPeople("people.text_3b43abd5f1")}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_36f150c296")}</FieldLabel>
          <DatePicker
            value={form.effectiveTo}
            onChange={(v) => patch({ effectiveTo: v })}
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
          onChange={(v) => patch({ cycleAnchorDate: v })}
          placeholder={tPeople("people.text_716e4e0a16")}
          ariaLabel={tPeople("people.text_6bba014254")}
          clearable={!isRotating}
        />
      </Field>
      <Field>
        <FieldLabel>{tPeople("people.text_cba6706cb5")}</FieldLabel>
        <HolidayCalendarSelect
          value={form.holidayCalendarOverrideRefId}
          onChange={(v) => patch({ holidayCalendarOverrideRefId: v })}
          placeholder={tPeople("people.text_99e8dfbe1e")}
          clearable
        />
      </Field>
    </form>
  )
}

export function EmployeeAssignmentModal(props: Readonly<EmployeeAssignmentModalProps>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(props.assignment)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        isEdit
          ? tPeople("people.conditional.k2558487ac6")
          : tPeople("people.conditional.k37deb5a043")
      }
      description={tPeople("people.text_df0c42df6b")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="employee-assignment-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? tPeople("people.conditional.kdecaec6a5e")
              : tPeople("people.conditional.k6611d41030")}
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
