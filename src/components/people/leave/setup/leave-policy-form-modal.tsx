import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateLeavePolicyCommand } from "@/api/generated/types/CreateLeavePolicyCommand"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { UpdateLeavePolicyRequest } from "@/api/generated/types/UpdateLeavePolicyRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { useAccrualTypeOptions, useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"

export interface LeavePolicyFormModalProps {
  open: boolean
  policy: LeavePolicyDto | null
  leaveTypes: LeaveTypeDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateLeavePolicyCommand) => Promise<unknown>
  onUpdate: (id: string, body: UpdateLeavePolicyRequest) => Promise<unknown>
}

interface PolicyState {
  leaveTypeId: string | null
  code: string
  name: string
  accrualType: string
  maxCarryOverDays: string
  carryOverExpiryMonths: string
  blockOnUnscheduledDay: boolean
}

function initialPolicyState(
  policy: LeavePolicyDto | null,
  leaveTypes: LeaveTypeDto[]
): PolicyState {
  if (!policy) {
    return {
      leaveTypeId: leaveTypes[0]?.refId ?? null,
      code: "",
      name: "",
      accrualType: "UPFRONT_YEARLY",
      maxCarryOverDays: "0",
      carryOverExpiryMonths: "",
      blockOnUnscheduledDay: true,
    }
  }
  const expiry = policy.carryOverExpiryMonths
  return {
    leaveTypeId: policy.leaveTypeRefId,
    code: policy.code,
    name: policy.name,
    accrualType: policy.accrualType,
    maxCarryOverDays: String(policy.maxCarryOverDays),
    carryOverExpiryMonths: expiry !== null && expiry !== undefined ? String(expiry) : "",
    blockOnUnscheduledDay: policy.blockOnUnscheduledDay,
  }
}

function LeavePolicyFormBody({
  policy,
  leaveTypes,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<LeavePolicyFormModalProps, "open" | "isPending">>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(policy)
  const [form, setForm] = React.useState(() => initialPolicyState(policy, leaveTypes))
  const [error, setError] = React.useState<string | null>(null)
  const leaveTypeLookup = useLeaveTypeLookupOptions({ isActive: true })
  const accrualTypes = useAccrualTypeOptions()
  const patch = (p: Partial<PolicyState>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.name.trim() || (!isEdit && (!form.leaveTypeId || !form.code.trim()))) {
      setError(tPeople("peopleUi.leaveSetup.policies.validationRequiredFields"))
      return
    }
    const base: UpdateLeavePolicyRequest = {
      name: form.name.trim(),
      accrualType: form.accrualType,
      maxCarryOverDays: Number(form.maxCarryOverDays) || 0,
      carryOverExpiryMonths: form.carryOverExpiryMonths ? Number(form.carryOverExpiryMonths) : null,
      blockOnUnscheduledDay: form.blockOnUnscheduledDay,
    }
    try {
      if (policy) {
        await onUpdate(policy.refId, base)
      } else if (form.leaveTypeId) {
        await onCreate({
          leaveTypeRefId: form.leaveTypeId,
          code: form.code.trim().toUpperCase(),
          ...base,
          entitlementRules: null,
        })
      }
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="leave-policy-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      {!isEdit && (
        <Field>
          <FieldLabel>{tPeople("people.text_ec3b708dd5")}</FieldLabel>
          <LabeledSelect
            value={form.leaveTypeId}
            onValueChange={(v) => patch({ leaveTypeId: v })}
            options={leaveTypeLookup.selectOptions}
            placeholder={tPeople("people.text_883847aeaa")}
            ariaLabel={tPeople("people.text_a83a577b10")}
          />
        </Field>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_35c173445b")}</FieldLabel>
          <Input
            value={form.code}
            disabled={isEdit}
            required
            placeholder={tPeople("peopleUi.leaveSetup.policies.codePlaceholder")}
            onChange={(e) => patch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_d145bb8309")}</FieldLabel>
          <Input
            value={form.name}
            required
            placeholder={tPeople("peopleUi.leaveSetup.policies.namePlaceholder")}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>{tPeople("people.text_082fd00e44")}</FieldLabel>
        <LabeledSelect
          value={form.accrualType}
          onValueChange={(v) => v && patch({ accrualType: v })}
          options={accrualTypes.selectOptions}
          ariaLabel={tPeople("people.text_8d08a78987")}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{tPeople("people.text_947b390884")}</FieldLabel>
          <Input
            type="number"
            min={0}
            step="0.5"
            value={form.maxCarryOverDays}
            onChange={(e) => patch({ maxCarryOverDays: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_79c8b8e029")}</FieldLabel>
          <Input
            type="number"
            min={1}
            placeholder={tPeople("people.text_80c3052d33")}
            value={form.carryOverExpiryMonths}
            onChange={(e) => patch({ carryOverExpiryMonths: e.target.value })}
          />
        </Field>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
        <div>
          <div className="font-medium">{tPeople("people.text_c7abb242fc")}</div>
          <div className="text-xs text-muted-foreground">{tPeople("people.text_2d919855a9")}</div>
        </div>
        <Switch
          checked={form.blockOnUnscheduledDay}
          onCheckedChange={(v) => patch({ blockOnUnscheduledDay: v })}
        />
      </label>
    </form>
  )
}

export function LeavePolicyFormModal(props: Readonly<LeavePolicyFormModalProps>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(props.policy)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        isEdit
          ? tPeople("people.conditional.k7f6c033995")
          : tPeople("people.conditional.kea542e97e3")
      }
      description={tPeople("people.text_6735691540")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="leave-policy-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? tPeople("people.conditional.k77d67ce3c0")
              : tPeople("people.conditional.k780584fbb5")}
          </Button>
        </>
      }
    >
      {props.open && (
        <LeavePolicyFormBody
          key={props.policy?.refId ?? "new"}
          policy={props.policy}
          leaveTypes={props.leaveTypes}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </OrgResponsiveModal>
  )
}
