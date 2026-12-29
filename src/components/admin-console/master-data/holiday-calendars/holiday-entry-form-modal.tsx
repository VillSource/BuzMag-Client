import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import type { UpsertHolidayEntryRequest } from "@/api/generated/types/UpsertHolidayEntryRequest"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { DatePicker } from "@/components/shared/date-picker"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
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

interface EntryState {
  holidayDate: string
  name: string
  internationalName: string
  holidayType: string
  substituteForDate: string
  isPaidByDefault: boolean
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k58d5386464", { defaultValue: "Holiday Date *" })}
          </FieldLabel>
          <DatePicker
            value={form.holidayDate}
            onChange={(v) => patch({ holidayDate: v })}
            placeholder={_adminOrgT("adminConsole.text.k2ecf439126", {
              defaultValue: "Pick holiday date",
            })}
            ariaLabel="Holiday Date"
            clearable={false}
            defaultMonthYear={defaultYear}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.kb71a6a0eb9", { defaultValue: "Holiday Type *" })}
          </FieldLabel>
          <LabeledSelect
            value={form.holidayType}
            onValueChange={(v) => v && patch({ holidayType: v })}
            options={holidayTypeOptions}
            ariaLabel="Holiday Type"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </FieldLabel>
        <Input
          required
          value={form.name}
          placeholder="Songkran Festival"
          onChange={(e) => patch({ name: e.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.k48abb31be5", { defaultValue: "International Name" })}
        </FieldLabel>
        <Input
          value={form.internationalName}
          placeholder="Thai New Year"
          onChange={(e) => patch({ internationalName: e.target.value })}
        />
      </Field>
      {form.holidayType === "SUBSTITUTE" && (
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.k82b304a3dd", { defaultValue: "Substitute For Date" })}
          </FieldLabel>
          <DatePicker
            value={form.substituteForDate}
            onChange={(v) => patch({ substituteForDate: v })}
            placeholder={_adminOrgT("adminConsole.text.k065ba39077", {
              defaultValue: "Original holiday date",
            })}
            ariaLabel="Substitute For Date"
            defaultMonthYear={defaultYear}
          />
        </Field>
      )}
      <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
        <div>
          <div className="font-medium">
            {_adminOrgT("adminConsole.text.kd26d33bfc2", {
              defaultValue: "Paid holiday by default",
            })}
          </div>
          <div className="text-xs text-muted-foreground">
            {_adminOrgT("adminConsole.text.k63339ab0e6", {
              defaultValue: "Employees observe this holiday as paid time off",
            })}
          </div>
        </div>
        <Switch
          checked={form.isPaidByDefault}
          onCheckedChange={(v) => patch({ isPaidByDefault: v })}
        />
      </label>
    </form>
  )
}

export function HolidayEntryFormModal(props: Readonly<HolidayEntryFormModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={props.entry ? "Edit Holiday Entry" : "Add Holiday Entry"}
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
