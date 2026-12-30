import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { AdjustLeaveBalanceCommand } from "@/api/generated/types/AdjustLeaveBalanceCommand"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"

interface AdjustFormProps {
  employeeId: string
  policyYear: number
  defaultLeaveTypeId?: string | null
  leaveTypes: LeaveTypeDto[]
  onOpenChange: (open: boolean) => void
  onAdjust: (body: AdjustLeaveBalanceCommand) => Promise<unknown>
}

function AdjustFormBody({
  employeeId,
  policyYear,
  defaultLeaveTypeId,
  leaveTypes,
  onOpenChange,
  onAdjust,
}: Readonly<AdjustFormProps>) {
  const { t: tPeople } = useTranslation()

  const [leaveTypeId, setLeaveTypeId] = React.useState<string | null>(
    defaultLeaveTypeId ?? leaveTypes[0]?.refId ?? null
  )
  const [deltaUnits, setDeltaUnits] = React.useState("1")
  const [remark, setRemark] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const leaveTypeLookup = useLeaveTypeLookupOptions({ isActive: true })

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const numDelta = Number(deltaUnits)
    if (!employeeId || !leaveTypeId) {
      setError(tPeople("peopleUi.leaveBalances.validation.selectLeaveType"))
      return
    }
    if (!Number.isFinite(numDelta) || numDelta === 0) {
      setError(tPeople("peopleUi.leaveBalances.validation.nonZeroDelta"))
      return
    }
    try {
      await onAdjust({
        employeeRefId: employeeId,
        leaveTypeRefId: leaveTypeId,
        policyYear,
        deltaUnits: numDelta,
        remark: remark.trim() || null,
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="leave-adjust-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>{tPeople("people.text_ec3b708dd5")}</FieldLabel>
        <LabeledSelect
          value={leaveTypeId}
          onValueChange={(v) => {
            setError(null)
            setLeaveTypeId(v)
          }}
          options={leaveTypeLookup.selectOptions}
          placeholder={tPeople("people.text_883847aeaa")}
          ariaLabel={tPeople("people.text_a83a577b10")}
        />
      </Field>
      <Field>
        <FieldLabel>{tPeople("people.text_5366196bb5")}</FieldLabel>
        <Input
          type="number"
          step="0.5"
          required
          value={deltaUnits}
          onChange={(e) => {
            setError(null)
            setDeltaUnits(e.target.value)
          }}
        />
      </Field>
      <Field>
        <FieldLabel>{tPeople("people.text_a2653dac4a")}</FieldLabel>
        <Textarea
          rows={2}
          value={remark}
          placeholder={tPeople("people.text_06b5d90187")}
          onChange={(e) => setRemark(e.target.value)}
        />
      </Field>
    </form>
  )
}

export function LeaveAdjustModal(
  props: Readonly<AdjustFormProps & { open: boolean; isPending: boolean }>
) {
  const { t: tPeople } = useTranslation()

  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={tPeople("peopleUi.leaveBalances.adjustModalTitle", { year: props.policyYear })}
      description={tPeople("people.text_545daa0c3c")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="leave-adjust-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_da0cd984ae")}
          </Button>
        </>
      }
    >
      {props.open && (
        <AdjustFormBody
          key={`${props.employeeId}-${props.defaultLeaveTypeId ?? "any"}`}
          employeeId={props.employeeId}
          policyYear={props.policyYear}
          defaultLeaveTypeId={props.defaultLeaveTypeId}
          leaveTypes={props.leaveTypes}
          onOpenChange={props.onOpenChange}
          onAdjust={props.onAdjust}
        />
      )}
    </OrgResponsiveModal>
  )
}
