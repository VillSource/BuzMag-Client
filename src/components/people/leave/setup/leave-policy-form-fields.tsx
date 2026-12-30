import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import type { useAccrualTypeOptions, useLeaveTypeLookupOptions } from "@/hooks/use-leave-options"

export interface PolicyFormState {
  leaveTypeId: string | null
  code: string
  name: string
  accrualType: string
  maxCarryOverDays: string
  carryOverExpiryMonths: string
  blockOnUnscheduledDay: boolean
}

export function LeavePolicyFormFields({
  isEdit,
  form,
  error,
  leaveTypeOptions,
  accrualTypeOptions,
  onPatch,
}: Readonly<{
  isEdit: boolean
  form: PolicyFormState
  error: string | null
  leaveTypeOptions: ReturnType<typeof useLeaveTypeLookupOptions>["selectOptions"]
  accrualTypeOptions: ReturnType<typeof useAccrualTypeOptions>["selectOptions"]
  onPatch: (patch: Partial<PolicyFormState>) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <>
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
            onValueChange={(v) => onPatch({ leaveTypeId: v })}
            options={leaveTypeOptions}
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
            onChange={(e) => onPatch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_d145bb8309")}</FieldLabel>
          <Input
            value={form.name}
            required
            placeholder={tPeople("peopleUi.leaveSetup.policies.namePlaceholder")}
            onChange={(e) => onPatch({ name: e.target.value })}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>{tPeople("people.text_082fd00e44")}</FieldLabel>
        <LabeledSelect
          value={form.accrualType}
          onValueChange={(v) => v && onPatch({ accrualType: v })}
          options={accrualTypeOptions}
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
            onChange={(e) => onPatch({ maxCarryOverDays: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_79c8b8e029")}</FieldLabel>
          <Input
            type="number"
            min={1}
            placeholder={tPeople("people.text_80c3052d33")}
            value={form.carryOverExpiryMonths}
            onChange={(e) => onPatch({ carryOverExpiryMonths: e.target.value })}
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
          onCheckedChange={(v) => onPatch({ blockOnUnscheduledDay: v })}
        />
      </label>
    </>
  )
}
