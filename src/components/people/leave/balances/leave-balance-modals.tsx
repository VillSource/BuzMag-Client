import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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

interface AccrueFormFieldsProps {
  leaveTypeId: string | null
  units: string
  carryOverUnits: string
  carryOverExpiresAt: string
  remark: string
  error: string | null
  policyYear: number
  leaveTypeOptions: ReturnType<typeof useLeaveTypeLookupOptions>["selectOptions"]
  onLeaveTypeChange: (value: string | null) => void
  onUnitsChange: (value: string) => void
  onCarryOverUnitsChange: (value: string) => void
  onCarryOverExpiresAtChange: (value: string) => void
  onRemarkChange: (value: string) => void
}

function AccrueFormFields({
  leaveTypeId,
  units,
  carryOverUnits,
  carryOverExpiresAt,
  remark,
  error,
  policyYear,
  leaveTypeOptions,
  onLeaveTypeChange,
  onUnitsChange,
  onCarryOverUnitsChange,
  onCarryOverExpiresAtChange,
  onRemarkChange,
}: Readonly<AccrueFormFieldsProps>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>{tPeople("people.text_ec3b708dd5")}</FieldLabel>
        <LabeledSelect
          value={leaveTypeId}
          onValueChange={onLeaveTypeChange}
          options={leaveTypeOptions}
          placeholder={tPeople("people.text_883847aeaa")}
          ariaLabel={tPeople("people.text_a83a577b10")}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{tPeople("people.text_58d5ad2a0e")}</FieldLabel>
          <Input
            type="number"
            step="0.5"
            min={0}
            required
            value={units}
            onChange={(e) => onUnitsChange(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_3e0536b793")}</FieldLabel>
          <Input
            type="number"
            step="0.5"
            min={0}
            value={carryOverUnits}
            onChange={(e) => onCarryOverUnitsChange(e.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>{tPeople("people.text_41044aae4b")}</FieldLabel>
        <DatePicker
          value={carryOverExpiresAt}
          onChange={onCarryOverExpiresAtChange}
          placeholder={tPeople("people.text_39d436aaba")}
          ariaLabel={tPeople("people.text_41044aae4b")}
          defaultMonthYear={policyYear}
        />
      </Field>
      <Field>
        <FieldLabel>{tPeople("people.text_a2653dac4a")}</FieldLabel>
        <Textarea
          rows={2}
          value={remark}
          placeholder={tPeople("people.text_1aa672ffb2")}
          onChange={(e) => onRemarkChange(e.target.value)}
        />
      </Field>
    </>
  )
}

function AccrueFormBody({
  employeeId,
  policyYear,
  defaultLeaveTypeId,
  leaveTypes,
  onOpenChange,
  onAccrue,
}: Readonly<AccrueFormProps>) {
  const { t: tPeople } = useTranslation()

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
      setError(tPeople("peopleUi.leaveBalances.validation.selectLeaveType"))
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
    <form
      id="leave-accrue-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <AccrueFormFields
        leaveTypeId={leaveTypeId}
        units={units}
        carryOverUnits={carryOverUnits}
        carryOverExpiresAt={carryOverExpiresAt}
        remark={remark}
        error={error}
        policyYear={policyYear}
        leaveTypeOptions={leaveTypeLookup.selectOptions}
        onLeaveTypeChange={(v) => {
          setError(null)
          setLeaveTypeId(v)
        }}
        onUnitsChange={setUnits}
        onCarryOverUnitsChange={setCarryOverUnits}
        onCarryOverExpiresAtChange={setCarryOverExpiresAt}
        onRemarkChange={setRemark}
      />
    </form>
  )
}

export function LeaveAccrueModal(
  props: Readonly<AccrueFormProps & { open: boolean; isPending: boolean }>
) {
  const { t: tPeople } = useTranslation()

  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={tPeople("peopleUi.leaveBalances.accrueModalTitle", { year: props.policyYear })}
      description={tPeople("people.text_f87f7da68a")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="leave-accrue-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_6bda8f5b95")}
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
