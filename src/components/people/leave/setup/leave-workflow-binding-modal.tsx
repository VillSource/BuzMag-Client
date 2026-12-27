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
import { useWorkflowDefinitionsList } from "@/hooks/use-workflow-definitions"

export interface LeaveWorkflowBindingModalProps {
  open: boolean
  binding: LeaveWorkflowBindingDto | null
  leaveTypes: LeaveTypeDto[]
  branchOptions: UnifiedOptionItemDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateLeaveWorkflowBindingCommand) => Promise<unknown>
  onUpdate: (
    id: string,
    body: UpdateLeaveWorkflowBindingRequest
  ) => Promise<unknown>
}

function usePublishedWorkflowOptions(): UnifiedOptionItemDto[] {
  const filters = React.useMemo(
    () => ({ page: 1, pageSize: 100, searchTerm: "", statusFilter: "published" as const, labelId: "all" }),
    []
  )
  const query = useWorkflowDefinitionsList(filters)
  return React.useMemo(
    () =>
      query.paged.items
        .filter((d) => Boolean(d.definitionId))
        .map((d) => {
          const id = d.definitionId ?? ""
          return { value: id, label: d.name || id, description: `v${d.version ?? 1} · ${id}`, disable: false, metadata: {} }
        }),
    [query.paged.items]
  )
}

function initialBindingState(binding: LeaveWorkflowBindingDto | null) {
  if (!binding) {
    return {
      triggerKey: "Leave.RequestSubmitted",
      leaveTypeId: null as string | null,
      branchId: null as string | null,
      workflowDefinitionId: null as string | null,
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

function WorkflowBindingFormBody({
  binding,
  branchOptions,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<LeaveWorkflowBindingModalProps, "open" | "isPending">>) {
  const [form, setForm] = React.useState(() => initialBindingState(binding))
  const [error, setError] = React.useState<string | null>(null)
  const wfOptions = usePublishedWorkflowOptions()
  const leaveTypeLookup = useLeaveTypeLookupOptions({ isActive: true })
  const patch = (p: Partial<typeof form>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.workflowDefinitionId || !form.triggerKey.trim()) {
      setError("Workflow Definition and Trigger Key are required.")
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
    <form id="leave-workflow-binding-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>Elsa Workflow Definition *</FieldLabel>
        <OptionSelect value={form.workflowDefinitionId} onChange={(v) => patch({ workflowDefinitionId: v })} options={wfOptions} filterLocally clearable={false} placeholder="Select published workflow..." title="Workflow Definition" />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field><FieldLabel>Trigger Key *</FieldLabel><Input required value={form.triggerKey} onChange={(e) => patch({ triggerKey: e.target.value })} /></Field>
        <Field><FieldLabel>Priority</FieldLabel><Input type="number" value={form.priority} onChange={(e) => patch({ priority: e.target.value })} /></Field>
      </div>
      <Field>
        <FieldLabel>Leave Type (optional)</FieldLabel>
        <LabeledSelect
          value={form.leaveTypeId}
          onValueChange={(v) => patch({ leaveTypeId: v })}
          options={leaveTypeLookup.selectOptions}
          emptyOptionLabel="All Leave Types"
          ariaLabel="Leave Type"
        />
      </Field>
      <Field>
        <FieldLabel>Tax Branch (optional)</FieldLabel>
        <OptionSelect value={form.branchId} onChange={(v) => patch({ branchId: v })} options={branchOptions} filterLocally clearable placeholder="All branches" title="Tax Branch" />
      </Field>
    </form>
  )
}

export function LeaveWorkflowBindingModal(props: Readonly<LeaveWorkflowBindingModalProps>) {
  const isEdit = Boolean(props.binding)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={isEdit ? "Edit Workflow Binding" : "New Leave Workflow Binding"}
      description="Route leave request events to an Elsa approval workflow"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="leave-workflow-binding-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit ? "Save binding" : "Create binding"}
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
