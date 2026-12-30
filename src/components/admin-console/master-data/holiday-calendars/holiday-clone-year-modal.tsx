import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { CloneHolidayCalendarYearRequest } from "@/api/generated/types/CloneHolidayCalendarYearRequest"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { HolidayCalendarSelect } from "@/components/shared/holiday-calendar-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"

export interface HolidayCloneYearModalProps {
  open: boolean
  sourceCalendarId: string
  sourceCalendarLabel: string
  sourceYear: number
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onClone: (data: CloneHolidayCalendarYearRequest) => Promise<unknown>
}

function HolidayCloneYearFormBody({
  sourceCalendarId,
  sourceCalendarLabel,
  sourceYear,
  onOpenChange,
  onClone,
}: Readonly<Omit<HolidayCloneYearModalProps, "open" | "isPending">>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [fromYear, setFromYear] = React.useState(String(sourceYear))
  const [targetCalendarId, setTargetCalendarId] = React.useState<string | null>(sourceCalendarId)
  const [targetYear, setTargetYear] = React.useState(String(sourceYear + 1))
  const [overwriteExisting, setOverwriteExisting] = React.useState(false)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const parsedSource = Number(fromYear)
    const parsedTarget = Number(targetYear)
    if (!targetCalendarId || parsedSource < 2000 || parsedTarget < 2000) {
      return
    }
    try {
      await onClone({
        sourceYear: parsedSource,
        targetHolidayCalendarRefId: targetCalendarId,
        targetYear: parsedTarget,
        overwriteExisting,
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form
      id="holiday-clone-year-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.ke8cbfa4d18", { defaultValue: "Source Year *" })}
          </FieldLabel>
          <Input
            type="number"
            min={2000}
            max={2100}
            value={fromYear}
            onChange={(e) => setFromYear(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>
            {_adminOrgT("adminConsole.text.kcdb0908dd2", { defaultValue: "Target Year *" })}
          </FieldLabel>
          <Input
            type="number"
            min={2000}
            max={2100}
            value={targetYear}
            onChange={(e) => setTargetYear(e.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel>
          {_adminOrgT("adminConsole.text.k6193b008b8", {
            defaultValue: "Target Holiday Calendar *",
          })}
        </FieldLabel>
        <HolidayCalendarSelect
          value={targetCalendarId}
          onChange={(v) => setTargetCalendarId(v)}
          clearable={false}
          activeOnly
          selectedLabels={{ [sourceCalendarId]: sourceCalendarLabel }}
        />
      </Field>
      <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
        <div>
          <div className="font-medium">
            {_adminOrgT("adminConsole.text.k2e0ed11c6b", {
              defaultValue: "Overwrite existing entries",
            })}
          </div>
          <div className="text-xs text-muted-foreground">
            {_adminOrgT("adminConsole.text.ka3d14bc86d", {
              defaultValue: "Replace holidays already defined on the same target date",
            })}
          </div>
        </div>
        <Switch checked={overwriteExisting} onCheckedChange={setOverwriteExisting} />
      </label>
    </form>
  )
}

export function HolidayCloneYearModal(props: Readonly<HolidayCloneYearModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={_adminOrgT("adminConsole.text.k33c27a1efa", { defaultValue: "Clone Holiday Year" })}
      description={_adminOrgT("adminUi.masterData.holidayCalendars.clone.description", {
        source: props.sourceCalendarLabel,
      })}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="holiday-clone-year-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("adminConsole.text.kfcb0488c56", { defaultValue: "Clone holidays" })}
          </Button>
        </>
      }
    >
      {props.open && (
        <HolidayCloneYearFormBody
          key={`${props.sourceCalendarId}-${props.sourceYear}`}
          sourceCalendarId={props.sourceCalendarId}
          sourceCalendarLabel={props.sourceCalendarLabel}
          sourceYear={props.sourceYear}
          onOpenChange={props.onOpenChange}
          onClone={props.onClone}
        />
      )}
    </AdminResponsiveModal>
  )
}
