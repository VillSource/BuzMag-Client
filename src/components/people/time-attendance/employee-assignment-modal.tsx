import { useTranslation } from "react-i18next"
import i18n from "@/lib/i18n"
import * as React from "react"
import type { AssignEmployeeScheduleCommand } from "@/api/generated/types/AssignEmployeeScheduleCommand"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import type { UpdateEmployeeScheduleAssignmentRequest } from "@/api/generated/types/UpdateEmployeeScheduleAssignmentRequest"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import {
  AssignmentFormFields,
  type AssignmentFormState,
} from "@/components/people/time-attendance/employee-assignment-fields"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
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
): AssignmentFormState {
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
  const [form, setForm] = React.useState(() => initialAssignmentState(assignment, templates))
  const [error, setError] = React.useState<string | null>(null)
  const templateLookup = useScheduleTemplateLookupOptions({ isActive: true })
  const patch = (p: Partial<AssignmentFormState>) => {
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
      <AssignmentFormFields
        form={form}
        error={error}
        isRotating={isRotating}
        templateOptions={templateLookup.selectOptions}
        onPatch={patch}
      />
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
