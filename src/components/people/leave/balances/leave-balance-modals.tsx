import * as React from "react"
import type { AccrueLeaveBalanceCommand } from "@/api/generated/types/AccrueLeaveBalanceCommand"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { DatePicker } from "@/components/shared/date-picker"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"

export { LeaveAdjustModal } from "@/components/people/leave/balances/leave-adjust-modal"

interface AccrueFormProps {
  employeeId: string
  policyYear: number
  defaultLeaveTypeId?: string | null
  leaveTypes: LeaveTypeDto[]
  onOpenChange: (open: boolean) => void
  onAccrue: (body: AccrueLeaveBalanceCommand) => Promise<unknown>
}

function AccrueFormBody({
  employeeId,
  policyYear,
  defaultLeaveTypeId,
  leaveTypes,
  onOpenChange,
  onAccrue,
}: Readonly<AccrueFormProps>) {
  const [leaveTypeId, setLeaveTypeId] = React.useState<string | null>(
    defaultLeaveTypeId ?? leaveTypes[0]?.refId ?? null
  )
  const [units, setUnits] = React.useState("6")
  const [carryOverUnits, setCarryOverUnits] = React.useState("0")
  const [carryOverExpiresAt, setCarryOverExpiresAt] = React.useState("")
  const [remark, setRemark] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const leaveTypeLookup = useLeaveTypeLookupOptions({ isActive: true })

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!employeeId || !leaveTypeId) {
      setError("Please select a leave type.")
      return
    }
    try {
      await onAccrue({
        employeeRefId: employeeId,
        leaveTypeRefId: leaveTypeId,
        policyYear,
        units: Number(units) || 0,
        carryOverUnits: Number(carryOverUnits) || 0,
        carryOverExpiresAt: carryOverExpiresAt || null,
        remark: remark.trim() || null,
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form id="leave-accrue-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>Leave Type *</FieldLabel>
        <LabeledSelect
          value={leaveTypeId}
          onValueChange={(v) => { setError(null); setLeaveTypeId(v) }}
          options={leaveTypeLookup.selectOptions}
          placeholder="Select leave type..."
          ariaLabel="Leave Type"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field><FieldLabel>Entitled Units *</FieldLabel><Input type="number" step="0.5" min={0} required value={units} onChange={(e) => setUnits(e.target.value)} /></Field>
        <Field><FieldLabel>Carry-Over Units</FieldLabel><Input type="number" step="0.5" min={0} value={carryOverUnits} onChange={(e) => setCarryOverUnits(e.target.value)} /></Field>
      </div>
      <Field>
        <FieldLabel>Carry-Over Expiry Date</FieldLabel>
        <DatePicker value={carryOverExpiresAt} onChange={setCarryOverExpiresAt} placeholder="No expiry" ariaLabel="Carry-Over Expiry Date" defaultMonthYear={policyYear} />
      </Field>
      <Field><FieldLabel>Remark</FieldLabel><Textarea rows={2} value={remark} placeholder="Annual frontload accrual..." onChange={(e) => setRemark(e.target.value)} /></Field>
    </form>
  )
}

export function LeaveAccrueModal(
  props: Readonly<AccrueFormProps & { open: boolean; isPending: boolean }>
) {
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={`Accrue Leave Balance · ${props.policyYear}`}
      description="Grant entitled leave units and optional carry-over"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="leave-accrue-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}Accrue
          </Button>
        </>
      }
    >
      {props.open && (
        <AccrueFormBody
          key={`${props.employeeId}-${props.defaultLeaveTypeId ?? "any"}`}
          employeeId={props.employeeId}
          policyYear={props.policyYear}
          defaultLeaveTypeId={props.defaultLeaveTypeId}
          leaveTypes={props.leaveTypes}
          onOpenChange={props.onOpenChange}
          onAccrue={props.onAccrue}
        />
      )}
    </OrgResponsiveModal>
  )
}
