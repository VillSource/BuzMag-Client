import * as React from "react"
import { SendIcon, Trash2Icon } from "lucide-react"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UpsertShiftRosterEntryCommand } from "@/api/generated/types/UpsertShiftRosterEntryCommand"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  getOptionLabel,
  useEffectiveDayTypeOptions,
  useRosterEntryTypeOptions,
  useScheduleResolutionSourceOptions,
  useShiftLookupOptions,
} from "@/hooks/use-time-attendance-options"
import { formatTimeShort } from "@/lib/people/time-attendance-helpers"

export interface RosterDayModalProps {
  open: boolean
  employeeId: string
  employeeName?: string
  workDate: string
  resolvedDay?: EffectiveDayScheduleDto
  rosterEntry?: ShiftRosterEntryDto
  shifts: ShiftDefinitionDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onUpsert: (body: UpsertShiftRosterEntryCommand) => Promise<unknown>
  onPublish: (refId: string) => Promise<unknown>
  onDelete: (refId: string) => Promise<unknown>
}

function ResolvedDayBanner({ resolvedDay }: Readonly<{ resolvedDay: EffectiveDayScheduleDto }>) {
  const dayTypes = useEffectiveDayTypeOptions()
  const sources = useScheduleResolutionSourceOptions()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
      <div className="flex flex-col gap-0.5">
        <span className="font-medium">
          Resolved: {getOptionLabel(dayTypes.labelMap, resolvedDay.dayType)}
          {resolvedDay.holidayName ? ` (${resolvedDay.holidayName})` : ""}
        </span>
        {resolvedDay.startTime && (
          <span className="text-muted-foreground">
            {formatTimeShort(resolvedDay.startTime)} – {formatTimeShort(resolvedDay.endTime)}
          </span>
        )}
      </div>
      <Badge variant="outline" className="text-[10px]">
        Source: {getOptionLabel(sources.labelMap, resolvedDay.resolutionSource)}
      </Badge>
    </div>
  )
}

function initialRosterState(
  rosterEntry: ShiftRosterEntryDto | undefined,
  resolvedDay: EffectiveDayScheduleDto | undefined,
  shifts: ShiftDefinitionDto[]
) {
  const fallbackShift: string | null =
    resolvedDay?.shiftDefinitionRefId ?? shifts[0]?.refId ?? null
  if (!rosterEntry) {
    return { entryType: "WORKING_SHIFT", shiftId: fallbackShift, note: "" }
  }
  return {
    entryType: rosterEntry.entryType,
    shiftId: (rosterEntry.shiftDefinitionRefId ?? fallbackShift) as string | null,
    note: rosterEntry.note ?? "",
  }
}

function RosterDayFormBody({
  employeeId,
  workDate,
  resolvedDay,
  rosterEntry,
  shifts,
  onOpenChange,
  onUpsert,
}: Readonly<Pick<
  RosterDayModalProps,
  "employeeId" | "workDate" | "resolvedDay" | "rosterEntry" | "shifts" | "onOpenChange" | "onUpsert"
>>) {
  const [form, setForm] = React.useState(() => initialRosterState(rosterEntry, resolvedDay, shifts))
  const [error, setError] = React.useState<string | null>(null)
  const entryTypes = useRosterEntryTypeOptions()
  const shiftLookup = useShiftLookupOptions({ isActive: true })
  const patch = (p: Partial<typeof form>) => {
    setError(null)
    setForm((s) => ({ ...s, ...p }))
  }
  const needsShift = form.entryType === "WORKING_SHIFT"

  const handleSave = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!employeeId || !workDate || (needsShift && !form.shiftId)) {
      setError("Please select a shift definition for a working day.")
      return
    }
    try {
      await onUpsert({
        employeeRefId: employeeId,
        workDate,
        entryType: form.entryType,
        shiftDefinitionRefId: needsShift ? form.shiftId : null,
        note: form.note.trim() || null,
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      {resolvedDay && <ResolvedDayBanner resolvedDay={resolvedDay} />}
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <form id="roster-day-form" onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-3.5">
        <Field>
          <FieldLabel>Entry Type *</FieldLabel>
          <LabeledSelect
            value={form.entryType}
            onValueChange={(v) => v && patch({ entryType: v })}
            options={entryTypes.selectOptions}
            ariaLabel="Entry Type"
          />
        </Field>
        {needsShift && (
          <Field>
            <FieldLabel>Shift Definition *</FieldLabel>
            <LabeledSelect
              value={form.shiftId}
              onValueChange={(v) => patch({ shiftId: v })}
              options={shiftLookup.selectOptions}
              placeholder="Select shift..."
              ariaLabel="Shift Definition"
            />
          </Field>
        )}
        <Field>
          <FieldLabel>Note</FieldLabel>
          <Textarea rows={2} value={form.note} placeholder="Optional shift swap or coverage note..." onChange={(e) => patch({ note: e.target.value })} />
        </Field>
      </form>
    </div>
  )
}

export function RosterDayModal(props: Readonly<RosterDayModalProps>) {
  const { rosterEntry, isPending, onOpenChange, onDelete, onPublish } = props
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={onOpenChange}
      title={`Roster Override · ${props.workDate}`}
      description={props.employeeName ? `Managing shift for ${props.employeeName}` : undefined}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {rosterEntry && (
              <Button type="button" size="sm" variant="destructive" disabled={isPending} onClick={async () => { await onDelete(rosterEntry.refId); onOpenChange(false) }}>
                <Trash2Icon />Remove
              </Button>
            )}
            {rosterEntry && rosterEntry.status !== "PUBLISHED" && (
              <Button type="button" size="sm" variant="outline" disabled={isPending} onClick={async () => { await onPublish(rosterEntry.refId); onOpenChange(false) }}>
                <SendIcon />Publish
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" form="roster-day-form" disabled={isPending}>
              {isPending && <Spinner className="size-3.5" />}Save override
            </Button>
          </div>
        </div>
      }
    >
      {props.open && (
        <RosterDayFormBody
          key={`${props.employeeId}-${props.workDate}-${rosterEntry?.refId ?? "new"}`}
          employeeId={props.employeeId}
          workDate={props.workDate}
          resolvedDay={props.resolvedDay}
          rosterEntry={rosterEntry}
          shifts={props.shifts}
          onOpenChange={onOpenChange}
          onUpsert={props.onUpsert}
        />
      )}
    </OrgResponsiveModal>
  )
}
