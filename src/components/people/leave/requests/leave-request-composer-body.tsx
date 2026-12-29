import * as React from "react"
import type { LeaveCalculationResultDto } from "@/api/generated/types/LeaveCalculationResultDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { LeaveAttachmentUploader } from "@/components/people/leave/requests/leave-attachment-uploader"
import { LeavePreviewCard } from "@/components/people/leave/requests/leave-preview-card"
import { DateRangePicker } from "@/components/shared/date-range-picker"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { OptionSelect } from "@/components/shared/option-select"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  filterLeaveDayPortionsByMeta,
  readLeaveTypeMetadata,
  useLeaveDayPortionOptions,
  useLeaveTypeLookupOptions,
} from "@/hooks/use-leave-options"
import { toLabeledOptions } from "@/hooks/use-time-attendance-options"
import { getAllowedLeavePortions, LEAVE_PORTION_OPTIONS } from "@/lib/people/leave-helpers"

const DEFAULT_PORTION_OPTIONS = LEAVE_PORTION_OPTIONS.map(({ value, label }) => ({
  value,
  label,
  description: null,
  disable: false,
  metadata: {},
}))

export interface ComposerFormState {
  employeeId: string | null
  leaveTypeId: string | null
  startDate: string
  endDate: string
  portion: string
  hoursPerDay: string
  reason: string
  attachmentRefs: string[]
}

function WorkerField({
  form,
  onPatch,
  workerOptions,
  isEdit,
}: Readonly<{
  form: ComposerFormState
  onPatch: (p: Partial<ComposerFormState>) => void
  workerOptions: UnifiedOptionItemDto[]
  isEdit: boolean
}>) {
  return (
    <Field>
      <FieldLabel>Worker *</FieldLabel>
      <OptionSelect
        value={form.employeeId}
        onChange={(v) => onPatch({ employeeId: v })}
        options={workerOptions}
        filterLocally
        clearable={false}
        disabled={isEdit}
        placeholder="Select worker..."
        title="Select Worker"
      />
    </Field>
  )
}

function LeaveRequestNotes({
  form,
  onPatch,
  required,
}: Readonly<{
  form: ComposerFormState
  onPatch: (p: Partial<ComposerFormState>) => void
  required: boolean | undefined
}>) {
  return (
    <>
      <Field>
        <FieldLabel>Reason</FieldLabel>
        <Textarea
          rows={2}
          value={form.reason}
          placeholder="Optional note for your manager..."
          onChange={(e) => onPatch({ reason: e.target.value })}
        />
      </Field>
      <LeaveAttachmentUploader
        employeeId={form.employeeId}
        attachmentRefs={form.attachmentRefs}
        required={required}
        onChange={(refs) => onPatch({ attachmentRefs: refs })}
      />
    </>
  )
}

export function LeaveRequestComposerFields({
  isEdit,
  form,
  workerOptions,
  selectedLeaveType,
  preview,
  previewLoading,
  previewError,
  onPatch,
}: Readonly<{
  isEdit: boolean
  form: ComposerFormState
  workerOptions: UnifiedOptionItemDto[]
  selectedLeaveType: LeaveTypeDto | null
  preview: LeaveCalculationResultDto | null
  previewLoading: boolean
  previewError: string | null
  onPatch: (p: Partial<ComposerFormState>) => void
}>) {
  const leaveTypeLookup = useLeaveTypeLookupOptions({ isActive: true })
  const portionEnum = useLeaveDayPortionOptions()
  const portionOptions = portionEnum.options.length ? portionEnum.options : DEFAULT_PORTION_OPTIONS

  const selectedLookupOpt = leaveTypeLookup.options.find((o) => o.value === form.leaveTypeId)
  const selectedMeta = readLeaveTypeMetadata(selectedLookupOpt)
  const allowedPortions = React.useMemo(
    () => toLabeledOptions(filterLeaveDayPortionsByMeta(portionOptions, selectedMeta)),
    [portionOptions, selectedMeta]
  )
  const noPortionsAvailable =
    allowedPortions.length === 0 || getAllowedLeavePortions(selectedLeaveType).length === 0

  const handleLeaveTypeChange = (nextId: string | null) => {
    const nextOpt = leaveTypeLookup.options.find((o) => o.value === nextId)
    const nextAllowed = filterLeaveDayPortionsByMeta(portionOptions, readLeaveTypeMetadata(nextOpt))
    const portionStillValid = nextAllowed.some((p) => p.value === form.portion)
    onPatch({
      leaveTypeId: nextId,
      portion: portionStillValid ? form.portion : (nextAllowed[0]?.value ?? ""),
    })
  }

  return (
    <div className="flex flex-col gap-3.5">
      <WorkerField form={form} onPatch={onPatch} workerOptions={workerOptions} isEdit={isEdit} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Leave Type *</FieldLabel>
          <LabeledSelect
            value={form.leaveTypeId}
            onValueChange={handleLeaveTypeChange}
            options={leaveTypeLookup.selectOptions}
            placeholder="Select leave type..."
            ariaLabel="Leave Type"
          />
        </Field>
        <Field>
          <FieldLabel>Portion *</FieldLabel>
          <LabeledSelect
            value={noPortionsAvailable ? null : form.portion}
            onValueChange={(v) => v && onPatch({ portion: v })}
            options={allowedPortions}
            disabled={noPortionsAvailable}
            ariaLabel="Portion"
          />
          {noPortionsAvailable && (
            <FieldError>This leave type has no available portions.</FieldError>
          )}
        </Field>
      </div>
      <Field>
        <FieldLabel>Leave Period *</FieldLabel>
        <DateRangePicker
          fromDate={form.startDate}
          toDate={form.endDate}
          onChange={({ fromDate, toDate }) => onPatch({ startDate: fromDate, endDate: toDate })}
          clearable={false}
          ariaLabel="Leave Period"
        />
      </Field>
      {!noPortionsAvailable && form.portion === "HOURS" && (
        <Field>
          <FieldLabel>Hours Per Day *</FieldLabel>
          <Input
            type="number"
            min={0.5}
            step="0.5"
            value={form.hoursPerDay}
            onChange={(e) => onPatch({ hoursPerDay: e.target.value })}
          />
        </Field>
      )}
      <LeavePreviewCard preview={preview} isLoading={previewLoading} errorMessage={previewError} />
      <LeaveRequestNotes
        form={form}
        onPatch={onPatch}
        required={selectedMeta?.requiresAttachment ?? selectedLeaveType?.requiresAttachment}
      />
    </div>
  )
}
