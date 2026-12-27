import * as React from "react"
import type { BulkPublishRosterEntriesCommand } from "@/api/generated/types/BulkPublishRosterEntriesCommand"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { DateRangePicker } from "@/components/shared/date-range-picker"
import { OptionSelect } from "@/components/shared/option-select"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"

export interface RosterBulkPublishModalProps {
  open: boolean
  defaultFromDate: string
  defaultToDate: string
  defaultEmployeeId?: string | null
  workerOptions: UnifiedOptionItemDto[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onBulkPublish: (body: BulkPublishRosterEntriesCommand) => Promise<unknown>
}

function BulkPublishFormBody({
  defaultFromDate,
  defaultToDate,
  defaultEmployeeId,
  workerOptions,
  onOpenChange,
  onBulkPublish,
}: Readonly<Omit<RosterBulkPublishModalProps, "open" | "isPending">>) {
  const [employeeId, setEmployeeId] = React.useState<string | null>(
    defaultEmployeeId ?? null
  )
  const [range, setRange] = React.useState({
    fromDate: defaultFromDate,
    toDate: defaultToDate,
  })
  const [error, setError] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!range.fromDate || !range.toDate || range.fromDate > range.toDate) {
      setError("Please select a valid date range.")
      return
    }
    try {
      await onBulkPublish({
        employeeRefId: employeeId,
        fromDate: range.fromDate,
        toDate: range.toDate,
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <form id="roster-bulk-publish-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}
      <Field>
        <FieldLabel>Worker (leave empty for all workers)</FieldLabel>
        <OptionSelect
          value={employeeId}
          onChange={(v) => setEmployeeId(v)}
          options={workerOptions}
          filterLocally
          clearable
          placeholder="All workers"
          title="Select Worker"
        />
      </Field>
      <Field>
        <FieldLabel>Date Range *</FieldLabel>
        <DateRangePicker
          fromDate={range.fromDate}
          toDate={range.toDate}
          onChange={(next) => {
            setError(null)
            setRange(next)
          }}
          clearable={false}
          ariaLabel="Bulk Publish Date Range"
        />
      </Field>
    </form>
  )
}

export function RosterBulkPublishModal(props: Readonly<RosterBulkPublishModalProps>) {
  return (
    <OrgResponsiveModal
      open={props.open}
      onOpenChange={props.onOpenChange}
      title="Bulk Publish Roster Entries"
      description="Publish all draft roster entries within a date range"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="roster-bulk-publish-form" disabled={props.isPending}>
            {props.isPending && <Spinner className="size-3.5" />}Publish drafts
          </Button>
        </>
      }
    >
      {props.open && (
        <BulkPublishFormBody
          key={`${props.defaultEmployeeId ?? "all"}-${props.defaultFromDate}-${props.defaultToDate}`}
          defaultFromDate={props.defaultFromDate}
          defaultToDate={props.defaultToDate}
          defaultEmployeeId={props.defaultEmployeeId}
          workerOptions={props.workerOptions}
          onOpenChange={props.onOpenChange}
          onBulkPublish={props.onBulkPublish}
        />
      )}
    </OrgResponsiveModal>
  )
}
