import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateHolidayCalendarCommand } from "@/api/generated/types/CreateHolidayCalendarCommand"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { UpdateHolidayCalendarRequest } from "@/api/generated/types/UpdateHolidayCalendarRequest"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

export interface HolidayCalendarFormModalProps {
  open: boolean
  calendar: HolidayCalendarSummaryDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (data: CreateHolidayCalendarCommand) => Promise<unknown>
  onUpdate: (id: string, data: UpdateHolidayCalendarRequest) => Promise<unknown>
}

interface CalFormState {
  code: string
  name: string
  internationalName: string
  countryCode: string | null
  description: string
  isSystemTemplate: boolean
  isActive: boolean
}

function initialCalState(calendar: HolidayCalendarSummaryDto | null): CalFormState {
  if (!calendar) {
    return {
      code: "",
      name: "",
      internationalName: "",
      countryCode: "TH",
      description: "",
      isSystemTemplate: false,
      isActive: true,
    }
  }
  return {
    code: calendar.code,
    name: calendar.name,
    internationalName: calendar.internationalName,
    countryCode: calendar.countryCode,
    description: calendar.description ?? "",
    isSystemTemplate: calendar.isSystemTemplate,
    isActive: calendar.isActive,
  }
}

function validateCalForm(form: CalFormState, isEdit: boolean): string | null {
  if (!form.countryCode) return "Please select a country."
  if (!form.name.trim() || !form.internationalName.trim()) {
    return "Name and International Name are required."
  }
  if (!isEdit && !form.code.trim()) return "Calendar code is required."
  return null
}

function HolidayCalendarFormBody({
  calendar,
  onOpenChange,
  onCreate,
  onUpdate,
}: Readonly<Omit<HolidayCalendarFormModalProps, "open" | "isPending">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(calendar)
  const [form, setForm] = React.useState(() => initialCalState(calendar))
  const [error, setError] = React.useState<string | null>(null)
  const patch = (p: Partial<CalFormState>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const validationErr = validateCalForm(form, isEdit)
    if (validationErr || !form.countryCode) {
      setError(validationErr)
      return
    }
    const common = {
      name: form.name.trim(),
      internationalName: form.internationalName.trim(),
      countryCode: form.countryCode,
      description: form.description.trim() || null,
    }
    try {
      if (calendar) await onUpdate(calendar.refId, common)
      else
        await onCreate({
          code: form.code.trim().toUpperCase(),
          ...common,
          isSystemTemplate: form.isSystemTemplate,
          isActive: form.isActive,
        })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="holiday-calendar-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k35c173445b", { defaultValue: "Code *" })}
          </FieldLabel>
          <Input
            value={form.code}
            disabled={isEdit}
            required
            placeholder="TH-STD"
            onChange={(e) => patch({ code: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k0f96626285", { defaultValue: "Country *" })}
          </FieldLabel>
          <MasterDataLookupSelect
            lookupKey="countries"
            value={form.countryCode}
            onChange={(v) => patch({ countryCode: v })}
            placeholder={_adminOrgT("adminConsole.text.k0c1d0f4ee6", {
              defaultValue: "Select country...",
            })}
            ariaLabel="Country"
            clearable={false}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input
          value={form.name}
          required
          placeholder="Thailand Standard Holidays"
          onChange={(e) => patch({ name: e.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </FieldLabel>
        <Input
          value={form.internationalName}
          required
          placeholder="Thailand Public & Bank Holidays"
          onChange={(e) => patch({ internationalName: e.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.k55f8ebc805", { defaultValue: "Description" })}
        </FieldLabel>
        <Textarea
          rows={2}
          value={form.description}
          placeholder={_adminOrgT("adminConsole.text.kba40661c4f", {
            defaultValue: "Optional notes...",
          })}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </Field>
      {!isEdit && (
        <div className="flex flex-col gap-2.5 rounded-lg border p-3">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              {_adminOrgT("adminConsole.text.k2d6b749c71", {
                defaultValue: "System template calendar",
              })}
            </span>
            <Switch
              checked={form.isSystemTemplate}
              onCheckedChange={(v) => patch({ isSystemTemplate: v })}
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              {_adminOrgT("adminConsole.text.ka314d668b9", { defaultValue: "Active immediately" })}
            </span>
            <Switch checked={form.isActive} onCheckedChange={(v) => patch({ isActive: v })} />
          </label>
        </div>
      )}
    </form>
  )
}

export function HolidayCalendarFormModal(props: Readonly<HolidayCalendarFormModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isEdit = Boolean(props.calendar)
  return (
    <AdminResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={isEdit ? "Edit Holiday Calendar" : "New Holiday Calendar"}
      description={
        isEdit ? `Updating ${props.calendar?.code}` : "Create a country or company holiday calendar"
      }
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="holiday-calendar-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {isEdit
              ? _adminOrgT("adminConsole.text.k179359b39e", { defaultValue: "Save changes" })
              : "Create calendar"}
          </Button>
        </>
      }
    >
      {props.open && (
        <HolidayCalendarFormBody
          key={props.calendar?.refId ?? "new"}
          calendar={props.calendar}
          onOpenChange={props.onOpenChange}
          onCreate={props.onCreate}
          onUpdate={props.onUpdate}
        />
      )}
    </AdminResponsiveModal>
  )
}
