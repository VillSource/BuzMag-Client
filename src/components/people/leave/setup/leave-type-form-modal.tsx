import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateLeaveTypeCommand } from "@/api/generated/types/CreateLeaveTypeCommand"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { UpdateLeaveTypeRequest } from "@/api/generated/types/UpdateLeaveTypeRequest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"

export interface LeaveTypeFormModalProps {
  open: boolean
  leaveType: LeaveTypeDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (body: CreateLeaveTypeCommand) => Promise<unknown>
  onUpdate: (id: string, body: UpdateLeaveTypeRequest) => Promise<unknown>
}

interface LtState {
  code: string
  name: string
  internationalName: string
  isPaid: boolean
  allowFullDay: boolean
  allowHalfDay: boolean
  allowHour: boolean
  countWeeklyOffAsLeave: boolean
  countPublicHolidayAsLeave: boolean
  requiresAttachment: boolean
  allowNegativeBalance: boolean
  isCompOff: boolean
}

function initialLtState(lt: LeaveTypeDto | null): LtState {
  if (!lt) {
    return {
      code: "",
      name: "",
      internationalName: "",
      isPaid: true,
      allowFullDay: true,
      allowHalfDay: true,
      allowHour: false,
      countWeeklyOffAsLeave: false,
      countPublicHolidayAsLeave: false,
      requiresAttachment: false,
      allowNegativeBalance: false,
      isCompOff: false,
    }
  }
  return {
    code: lt.code,
    name: lt.name,
    internationalName: lt.internationalName ?? "",
    isPaid: lt.isPaid,
    allowFullDay: lt.allowFullDay,
    allowHalfDay: lt.allowHalfDay,
    allowHour: lt.allowHour,
    countWeeklyOffAsLeave: lt.countWeeklyOffAsLeave,
    countPublicHolidayAsLeave: lt.countPublicHolidayAsLeave,
    requiresAttachment: lt.requiresAttachment,
    allowNegativeBalance: lt.allowNegativeBalance,
    isCompOff: lt.isCompOff,
  }
}

const FLAG_ITEMS: Array<{ key: keyof LtState; label: string }> = [
  { key: "isPaid", label: "Paid leave" },
  { key: "allowFullDay", label: "Allow full day" },
  { key: "allowHalfDay", label: "Allow half day" },
  { key: "allowHour", label: "Allow hourly" },
  { key: "countWeeklyOffAsLeave", label: "Count weekly off as leave" },
  { key: "countPublicHolidayAsLeave", label: "Count public holiday as leave" },
  { key: "requiresAttachment", label: "Requires attachment" },
  { key: "allowNegativeBalance", label: "Allow negative balance" },
  { key: "isCompOff", label: "Compensatory time off (Comp-Off)" },
]

function LeaveTypeFormBody({
  leaveType,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<LeaveTypeFormModalProps, "open" | "isPending">>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(leaveType)
  const [form, setForm] = React.useState(() => initialLtState(leaveType))
  const patch = (p: Partial<LtState>) => setForm((s) => ({ ...s, ...p }))

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    const { code, ...rest } = form
    const base: UpdateLeaveTypeRequest = {
      ...rest,
      name: form.name.trim(),
      internationalName: form.internationalName.trim() || null,
    }
    try {
      if (leaveType) {
        await onUpdate(leaveType.refId, base)
      } else if (code.trim()) {
        await onCreate({ code: code.trim().toUpperCase(), ...base })
      }
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="leave-type-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{tPeople("people.text_35c173445b")}</FieldLabel>
          <Input
            value={form.code}
            disabled={isEdit}
            required
            placeholder="ANNUAL"
            onChange={(e) => patch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_d145bb8309")}</FieldLabel>
          <Input
            value={form.name}
            required
            placeholder={tPeople("people.text_29a915169b")}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>{tPeople("people.text_48abb31be5")}</FieldLabel>
        <Input
          value={form.internationalName}
          placeholder={tPeople("people.text_771a1d4922")}
          onChange={(e) => patch({ internationalName: e.target.value })}
        />
      </Field>
      <div className="divide-y rounded-lg border">
        {FLAG_ITEMS.map(({ key }) => (
          <label key={key} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span>{tPeople(`people.flags.${key}`)}</span>
            <Switch checked={Boolean(form[key])} onCheckedChange={(v) => patch({ [key]: v })} />
          </label>
        ))}
      </div>
    </form>
  )
}

export function LeaveTypeFormModal(props: Readonly<LeaveTypeFormModalProps>) {
  const { t: tPeople } = useTranslation()

  const isEdit = Boolean(props.leaveType)
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        isEdit
          ? tPeople("people.conditional.k646298b72d")
          : tPeople("people.conditional.k9c321f4add")
      }
      description={tPeople("people.text_3c585ae698")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="leave-type-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? tPeople("people.conditional.kb2a3c63d2d")
              : tPeople("people.conditional.kaf7ae2a64d")}
          </Button>
        </>
      }
    >
      {props.open && (
        <LeaveTypeFormBody
          key={props.leaveType?.refId ?? "new"}
          leaveType={props.leaveType}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </OrgResponsiveModal>
  )
}
