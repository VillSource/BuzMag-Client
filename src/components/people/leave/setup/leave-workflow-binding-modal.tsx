import { usePublishedWorkflowOptions } from "@/components/people/leave/setup/use-published-workflow-options"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateLeaveWorkflowBindingCommand } from "@/api/generated/types/CreateLeaveWorkflowBindingCommand"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { LeaveWorkflowBindingDto } from "@/api/generated/types/LeaveWorkflowBindingDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import type { UpdateLeaveWorkflowBindingRequest } from "@/api/generated/types/UpdateLeaveWorkflowBindingRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { OptionSelect } from "@/components/shared/option-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"

export interface LeaveWorkflowBindingModalProps {
  open: boolean
  binding: LeaveWorkflowBindingDto | null
  leaveTypes: LeaveTypeDto[]
  branchOptions: UnifiedOptionItemDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateLeaveWorkflowBindingCommand) => Promise<unknown>
  onUpdate: (id: string, body: UpdateLeaveWorkflowBindingRequest) => Promise<unknown>
}

interface WorkflowBindingFormState {
  triggerKey: string
  leaveTypeId: string | null
  branchId: string | null
  workflowDefinitionId: string | null
  priority: string
}

function initialBindingState(binding: LeaveWorkflowBindingDto | null): WorkflowBindingFormState {
  if (!binding) {
    return {
      triggerKey: "Leave.RequestSubmitted",
      leaveTypeId: null,
      branchId: null,
      workflowDefinitionId: null,
      priority: "0",
    }
  }
  return {
    triggerKey: binding.triggerKey,
    leaveTypeId: binding.leaveTypeRefId,
    branchId: binding.branchRefId,
    workflowDefinitionId: binding.workflowDefinitionId,
    priority: String(binding.priority),
  }
}

function WorkflowBindingFormFields({
  form,
  error,
  wfOptions,
  leaveTypeOptions,
  branchOptions,
  onPatch,
}: Readonly<{
  form: WorkflowBindingFormState
  error: string | null
  wfOptions: UnifiedOptionItemDto[]
  leaveTypeOptions: ReturnType<typeof useLeaveTypeLookupOptions>["selectOptions"]
  branchOptions: UnifiedOptionItemDto[]
  onPatch: (patch: Partial<WorkflowBindingFormState>) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>{tPeople("people.text_e68d1c5d8e")}</FieldLabel>
        <OptionSelect
          value={form.workflowDefinitionId}
          onChange={(v) => onPatch({ workflowDefinitionId: v })}
          options={wfOptions}
          filterLocally
          clearable={false}
          placeholder={tPeople("people.text_b6fd75df7a")}
          title={tPeople("people.text_651ae4e232")}
        />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_a5627a9ac3")}</FieldLabel>
          <Input
            required
            value={form.triggerKey}
            onChange={(e) => onPatch({ triggerKey: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_886cbff9d9")}</FieldLabel>
          <Input
            type="number"
            value={form.priority}
            onChange={(e) => onPatch({ priority: e.target.value })}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>{tPeople("people.text_8db08cc7ad")}</FieldLabel>
        <LabeledSelect
          value={form.leaveTypeId}
          onValueChange={(v) => onPatch({ leaveTypeId: v })}
          options={leaveTypeOptions}
          emptyOptionLabel={tPeople("people.text_5d304527a4")}
          ariaLabel={tPeople("people.text_a83a577b10")}
        />
      </Field>
      <Field>
        <FieldLabel>{tPeople("people.text_3c2a321c45")}</FieldLabel>
        <OptionSelect
          value={form.branchId}
          onChange={(v) => onPatch({ branchId: v })}
          options={branchOptions}
          filterLocally
          clearable
          placeholder={tPeople("people.text_25c237466c")}
          title={tPeople("people.text_0f0e57981f")}
        />
      </Field>
    </>
  )
}

function WorkflowBindingFormBody({
  binding,
  branchOptions,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<LeaveWorkflowBindingModalProps, "open" | "isPending">>) {
  const { t: tPeople } = useTranslation()

  const [form, setForm] = React.useState(() => initialBindingState(binding))
  const [error, setError] = React.useState<string | null>(null)
  const wfOptions = usePublishedWorkflowOptions()
  const leaveTypeLookup = useLeaveTypeLookupOptions({ isActive: true })
  const patch = (p: Partial<WorkflowBindingFormState>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.workflowDefinitionId || !form.triggerKey.trim()) {
      setError(tPeople("peopleUi.leaveSetup.workflowBindings.validationRequiredFields"))
      return
    }
    const base = {
      workflowDefinitionId: form.workflowDefinitionId,
      triggerKey: form.triggerKey.trim(),
      leaveTypeRefId: form.leaveTypeId,
      branchRefId: form.branchId,
      priority: Number(form.priority) || 0,
    }
    try {
      if (binding) await onUpdate(binding.refId, base)
      else await onCreate(base)
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="leave-workflow-binding-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <WorkflowBindingFormFields
        form={form}
        error={error}
        wfOptions={wfOptions}
        leaveTypeOptions={leaveTypeLookup.selectOptions}
        branchOptions={branchOptions}
        onPatch={patch}
      />
    </form>
  )
}

export function LeaveWorkflowBindingModal(props: Readonly<LeaveWorkflowBindingModalProps>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(props.binding)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        isEdit
          ? tPeople("people.conditional.k48a53f03fd")
          : tPeople("people.conditional.k25148de7d8")
      }
      description={tPeople("people.text_5b692471fa")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="leave-workflow-binding-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? tPeople("people.conditional.k908497423c")
              : tPeople("people.conditional.k269a466f5e")}
          </Button>
        </>
      }
    >
      {props.open && (
        <WorkflowBindingFormBody
          key={props.binding?.refId ?? "new"}
          binding={props.binding}
          leaveTypes={props.leaveTypes}
          branchOptions={props.branchOptions}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </OrgResponsiveModal>
  )
}
