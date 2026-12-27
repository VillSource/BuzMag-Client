import * as React from "react"
import type { CreateWorkScheduleTemplateCommand } from "@/api/generated/types/CreateWorkScheduleTemplateCommand"
import type { UpdateWorkScheduleTemplateRequest } from "@/api/generated/types/UpdateWorkScheduleTemplateRequest"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  useHolidayBehaviorOptions,
  useScheduleModeOptions,
} from "@/hooks/use-time-attendance-options"

export interface ScheduleTemplateFormModalProps {
  open: boolean
  template: WorkScheduleTemplateSummaryDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateWorkScheduleTemplateCommand) => Promise<unknown>
  onUpdate: (
    id: string,
    body: UpdateWorkScheduleTemplateRequest
  ) => Promise<unknown>
}

function initialTemplateState(template: WorkScheduleTemplateSummaryDto | null) {
  if (!template) {
    return {
      code: "",
      name: "",
      scheduleMode: "FIXED_WEEKLY",
      holidayBehavior: "AUTO_OFF",
      cycleLengthDays: "14",
    }
  }
  return {
    code: template.code,
    name: template.name,
    scheduleMode: template.scheduleMode,
    holidayBehavior: template.holidayBehavior,
    cycleLengthDays: String(template.cycleLengthDays ?? 14),
  }
}

function ScheduleTemplateFormBody({
  template,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<ScheduleTemplateFormModalProps, "open" | "isPending">>) {
  const isEdit = Boolean(template)
  const [form, setForm] = React.useState(() => initialTemplateState(template))
  const scheduleModes = useScheduleModeOptions()
  const holidayBehaviors = useHolidayBehaviorOptions()
  const patch = (p: Partial<typeof form>) => setForm((s) => ({ ...s, ...p }))
  const needsCycle = form.scheduleMode === "ROTATING_CYCLE"

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    const payload = {
      name: form.name.trim(),
      scheduleMode: form.scheduleMode,
      holidayBehavior: form.holidayBehavior,
      cycleLengthDays: needsCycle ? Number(form.cycleLengthDays) : null,
    }
    try {
      if (template) {
        await onUpdate(template.refId, payload)
      } else if (form.code.trim()) {
        await onCreate({
          code: form.code.trim().toUpperCase(),
          ...payload,
          patternDays: null,
        })
      }
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form id="schedule-template-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field><FieldLabel>Code *</FieldLabel><Input value={form.code} disabled={isEdit} required placeholder="OFFICE-5D" onChange={(e) => patch({ code: e.target.value })} /></Field>
        <Field><FieldLabel>Name *</FieldLabel><Input value={form.name} required placeholder="Mon–Fri Standard Office" onChange={(e) => patch({ name: e.target.value })} /></Field>
      </div>
      <Field>
        <FieldLabel>Schedule Mode *</FieldLabel>
        <LabeledSelect
          value={form.scheduleMode}
          onValueChange={(v) => v && patch({ scheduleMode: v })}
          options={scheduleModes.selectOptions}
          ariaLabel="Schedule Mode"
        />
      </Field>
      <Field>
        <FieldLabel>Public Holiday Behavior *</FieldLabel>
        <LabeledSelect
          value={form.holidayBehavior}
          onValueChange={(v) => v && patch({ holidayBehavior: v })}
          options={holidayBehaviors.selectOptions}
          ariaLabel="Public Holiday Behavior"
        />
      </Field>
      {needsCycle && (
        <Field>
          <FieldLabel>Cycle Length (days) *</FieldLabel>
          <Input type="number" min={2} max={60} required value={form.cycleLengthDays} onChange={(e) => patch({ cycleLengthDays: e.target.value })} />
        </Field>
      )}
    </form>
  )
}

export function ScheduleTemplateFormModal(props: Readonly<ScheduleTemplateFormModalProps>) {
  const isEdit = Boolean(props.template)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={isEdit ? "Edit Schedule Template" : "New Work Schedule Template"}
      description="Define schedule cadence and public holiday behavior"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="schedule-template-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit ? "Save template" : "Create template"}
          </Button>
        </>
      }
    >
      {props.open && (
        <ScheduleTemplateFormBody
          key={props.template?.refId ?? "new"}
          template={props.template}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </OrgResponsiveModal>
  )
}
