import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import type { UpsertHolidayEntryRequest } from "@/api/generated/types/UpsertHolidayEntryRequest"
import {
  type EntryState,
  HolidayEntryFields,
} from "@/components/admin-console/master-data/holiday-calendars/holiday-entry-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useMasterDataEnumOptions } from "@/hooks/use-master-data-options"
import { toLabeledOptions } from "@/hooks/use-time-attendance-options"

export interface HolidayEntryFormModalProps {
  open: boolean
  entry: HolidayEntryDto | null
  defaultDate?: string
  defaultYear?: number
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: UpsertHolidayEntryRequest) => Promise<unknown>
}

function initialEntryState(entry: HolidayEntryDto | null, defaultDate?: string): EntryState {
  if (!entry) {
    return {
      holidayDate: defaultDate ?? "",
      name: "",
      internationalName: "",
      holidayType: "PUBLIC",
      substituteForDate: "",
      isPaidByDefault: true,
    }
  }
  return {
    holidayDate: entry.holidayDate.slice(0, 10),
    name: entry.name,
    internationalName: entry.internationalName ?? "",
    holidayType: entry.holidayType,
    substituteForDate: entry.substituteForDate ? entry.substituteForDate.slice(0, 10) : "",
    isPaidByDefault: entry.isPaidByDefault,
  }
}

function HolidayEntryFormBody({
  entry,
  defaultDate,
  defaultYear,
  onOpenChange,
  onSave,
}: Readonly<Omit<HolidayEntryFormModalProps, "open" | "isPending">>) {
  const [form, setForm] = React.useState(() => initialEntryState(entry, defaultDate))
  const [error, setError] = React.useState<string | null>(null)
  const holidayTypesQuery = useMasterDataEnumOptions("holidayTypes")
  const holidayTypeOptions = React.useMemo(
    () => toLabeledOptions(holidayTypesQuery.options),
    [holidayTypesQuery.options]
  )
  const patch = (p: Partial<EntryState>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!form.holidayDate || !form.name.trim()) {
      setError("Holiday date and name are required.")
      return
    }
    try {
      await onSave({
        holidayDate: form.holidayDate,
        name: form.name.trim(),
        internationalName: form.internationalName.trim() || null,
        holidayType: form.holidayType,
        substituteForDate:
          form.holidayType === "SUBSTITUTE" && form.substituteForDate
            ? form.substituteForDate
            : null,
        isPaidByDefault: form.isPaidByDefault,
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="holiday-entry-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <HolidayEntryFields
        form={form}
        defaultYear={defaultYear}
        holidayTypeOptions={holidayTypeOptions}
        patch={patch}
      />
    </form>
  )
}

export function HolidayEntryFormModal(props: Readonly<HolidayEntryFormModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={
        props.entry
          ? _adminOrgT("adminUi.masterData.holidayCalendars.entryForm.editTitle")
          : _adminOrgT("adminUi.masterData.holidayCalendars.entryForm.createTitle")
      }
      description={_adminOrgT("adminConsole.text.k9b5aca8dbd", {
        defaultValue: "Configure holiday date, type, and pay rule",
      })}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="holiday-entry-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("adminConsole.text.k1d890f0def", { defaultValue: "Save holiday" })}
          </Button>
        </>
      }
    >
      {props.open && (
        <HolidayEntryFormBody
          key={props.entry?.refId ?? props.defaultDate ?? "new"}
          entry={props.entry}
          defaultDate={props.defaultDate}
          defaultYear={props.defaultYear}
          onOpenChange={props.onOpenChange}
          onSave={props.onSave}
        />
      )}
    </AdminResponsiveModal>
  )
}
