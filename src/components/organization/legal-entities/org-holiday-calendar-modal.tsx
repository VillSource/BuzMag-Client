import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { HolidayCalendarSelect } from "@/components/shared/holiday-calendar-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { useHolidayCalendarDetail } from "@/hooks/use-master-data-holiday-calendars"

export interface OrgHolidayCalendarModalProps {
  open: boolean
  title: string
  description: string
  countryCode?: string
  initialCalendarId: string | null | undefined
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (holidayCalendarId: string | null) => Promise<unknown>
}

function OrgHolidayCalendarForm({
  countryCode,
  initialCalendarId,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  countryCode?: string
  initialCalendarId: string | null | undefined
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (holidayCalendarId: string | null) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [calendarId, setCalendarId] = React.useState<string | null>(initialCalendarId ?? null)
  const detail = useHolidayCalendarDetail(initialCalendarId ?? null)
  const selectedLabels = React.useMemo(() => {
    if (!detail.data) return undefined
    return {
      [detail.data.refId]: `${detail.data.code} — ${detail.data.name}`,
    }
  }, [detail.data])

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (isPending) return
    try {
      await onSave(calendarId)
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="org-holiday-calendar-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3"
    >
      <Field>
        <FieldLabel>
          {_adminOrgT("organization.text.kdb7dd22e36", { defaultValue: "Holiday Calendar" })}
        </FieldLabel>
        <HolidayCalendarSelect
          value={calendarId}
          onChange={(v) => setCalendarId(v)}
          countryCode={countryCode}
          selectedLabels={selectedLabels}
          placeholder={_adminOrgT("organization.text.k3667c2c9a4", {
            defaultValue: "None (clear assignment)",
          })}
          clearable
        />
      </Field>
    </form>
  )
}

export function OrgHolidayCalendarModal({
  open,
  title,
  description,
  countryCode,
  initialCalendarId,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<OrgHolidayCalendarModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <OrgResponsiveModal
      open={open}
      onOpenChange={(nextOpen) => !isPending && onOpenChange(nextOpen)}
      title={title}
      description={description}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("organization.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="org-holiday-calendar-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("organization.text.kefc007a393", { defaultValue: "Save" })}
          </Button>
        </>
      }
    >
      {open && (
        <OrgHolidayCalendarForm
          key={initialCalendarId ?? "none"}
          countryCode={countryCode}
          initialCalendarId={initialCalendarId}
          isPending={isPending}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )}
    </OrgResponsiveModal>
  )
}
