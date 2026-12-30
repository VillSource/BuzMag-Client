import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CreateHolidayCalendarCommand } from "@/api/generated/types/CreateHolidayCalendarCommand"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { UpdateHolidayCalendarRequest } from "@/api/generated/types/UpdateHolidayCalendarRequest"
import {
  type CalFormState,
  HolidayCalendarFormFields,
} from "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export interface HolidayCalendarFormModalProps {
  open: boolean
  calendar: HolidayCalendarSummaryDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (data: CreateHolidayCalendarCommand) => Promise<unknown>
  onUpdate: (id: string, data: UpdateHolidayCalendarRequest) => Promise<unknown>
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
      <HolidayCalendarFormFields form={form} isEdit={isEdit} patch={patch} />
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
      title={
        isEdit
          ? _adminOrgT("adminUi.masterData.holidayCalendars.form.editTitle")
          : _adminOrgT("adminUi.masterData.holidayCalendars.form.createTitle")
      }
      description={
        isEdit
          ? _adminOrgT("adminUi.masterData.holidayCalendars.form.editDescription", {
              code: props.calendar?.code ?? "",
            })
          : _adminOrgT("adminUi.masterData.holidayCalendars.form.createDescription")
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
