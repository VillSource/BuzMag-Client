import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: tPeople } = useTranslation()

  return (
    <Field>
      <FieldLabel>{tPeople("people.text_7988194030")}</FieldLabel>
      <OptionSelect
        value={form.employeeId}
        onChange={(v) => onPatch({ employeeId: v })}
        options={workerOptions}
        filterLocally
        clearable={false}
        disabled={isEdit}
        placeholder={tPeople("people.text_9117c50550")}
        title={tPeople("people.text_949a892d2f")}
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
  const { t: tPeople } = useTranslation()

  return (
    <>
      <Field>
        <FieldLabel>{tPeople("people.text_f219cc0614")}</FieldLabel>
        <Textarea
          rows={2}
          value={form.reason}
          placeholder={tPeople("people.text_1b4642b79d")}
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
  const { t: tPeople } = useTranslation()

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
          <FieldLabel>{tPeople("people.text_ec3b708dd5")}</FieldLabel>
          <LabeledSelect
            value={form.leaveTypeId}
            onValueChange={handleLeaveTypeChange}
            options={leaveTypeLookup.selectOptions}
            placeholder={tPeople("people.text_883847aeaa")}
            ariaLabel={tPeople("people.text_a83a577b10")}
          />
        </Field>
        <Field>
          <FieldLabel>{tPeople("people.text_019eb3b9c0")}</FieldLabel>
          <LabeledSelect
            value={noPortionsAvailable ? null : form.portion}
            onValueChange={(v) => v && onPatch({ portion: v })}
            options={allowedPortions}
            disabled={noPortionsAvailable}
            ariaLabel={tPeople("people.text_63b4f99a0b")}
          />
          {noPortionsAvailable && <FieldError>{tPeople("people.text_c58bdaece3")}</FieldError>}
        </Field>
      </div>
      <Field>
        <FieldLabel>{tPeople("people.text_e66ed6be25")}</FieldLabel>
        <DateRangePicker
          fromDate={form.startDate}
          toDate={form.endDate}
          onChange={({ fromDate, toDate }) => onPatch({ startDate: fromDate, endDate: toDate })}
          clearable={false}
          ariaLabel={tPeople("people.text_745bdee070")}
        />
      </Field>
      {!noPortionsAvailable && form.portion === "HOURS" && (
        <Field>
          <FieldLabel>{tPeople("people.text_b8863fc8af")}</FieldLabel>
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
