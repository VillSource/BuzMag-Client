import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateLeavePolicyCommand } from "@/api/generated/types/CreateLeavePolicyCommand"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { UpdateLeavePolicyRequest } from "@/api/generated/types/UpdateLeavePolicyRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import {
  LeavePolicyFormFields,
  type PolicyFormState,
} from "@/components/people/leave/setup/leave-policy-form-fields"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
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

function initialPolicyState(
  policy: LeavePolicyDto | null,
  leaveTypes: LeaveTypeDto[]
): PolicyFormState {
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
  const patch = (p: Partial<PolicyFormState>) => {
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
      <LeavePolicyFormFields
        isEdit={isEdit}
        form={form}
        error={error}
        leaveTypeOptions={leaveTypeLookup.selectOptions}
        accrualTypeOptions={accrualTypes.selectOptions}
        onPatch={patch}
      />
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
