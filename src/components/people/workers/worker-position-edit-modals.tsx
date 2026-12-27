import * as React from "react"
import type { EndAssignmentBody } from "@/api/generated/types/EndAssignmentBody"
import type { PositionAssignmentDto } from "@/api/generated/types/PositionAssignmentDto"
import type { UpdateAssignmentBody } from "@/api/generated/types/UpdateAssignmentBody"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { usePeopleTaxBranchOptions } from "@/hooks/use-people-lookups"
import {
  fromDateInputValue,
  normalizeNullableText,
  safeStr,
  toDateInputValue,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export function WorkerEditAssignmentModal({
  open,
  assignment,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  open: boolean
  assignment: PositionAssignmentDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (refId: string, body: UpdateAssignmentBody) => Promise<unknown>
}>) {
  if (!open || !assignment) {
    return null
  }
  return (
    <EditAssignmentInner
      key={assignment.referenceId}
      assignment={assignment}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

function EditAssignmentInner({
  assignment,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  assignment: PositionAssignmentDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (refId: string, body: UpdateAssignmentBody) => Promise<unknown>
}>) {
  const branchOpts = usePeopleTaxBranchOptions(assignment.legalEntityRefId)
  const [effFrom, setEffFrom] = React.useState(() =>
    toDateInputValue(assignment.effectiveFrom)
  )
  const [effTo, setEffTo] = React.useState(() =>
    toDateInputValue(assignment.effectiveTo)
  )
  const [fte, setFte] = React.useState(() =>
    String(toSafeNumber(assignment.ftePercentage, 100))
  )
  const [branchRefId, setBranchRefId] = React.useState(() =>
    safeStr(assignment.workLocationTaxBranchRefId)
  )
  const [reason, setReason] = React.useState("")

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effFromUtc = fromDateInputValue(effFrom)
    if (!effFromUtc || isPending) {
      return
    }
    try {
      await onSave(assignment.referenceId, {
        effectiveFromUtc: effFromUtc,
        effectiveToUtc: fromDateInputValue(effTo),
        ftePercentage: toSafeNumber(fte, 100),
        workLocationTaxBranchRefId: normalizeNullableText(branchRefId),
        reason: normalizeNullableText(reason),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title="Edit position assignment"
      description={`${assignment.positionCode} — ${assignment.positionTitle}`}
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="edit-seat-form" disabled={!effFrom || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Save changes
          </Button>
        </>
      }
    >
      <form id="edit-seat-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5"><Label>Effective from *</Label><PeopleDatePicker value={effFrom} onChange={setEffFrom} clearable={false} /></div>
          <div className="flex flex-col gap-1.5"><Label>Effective to</Label><PeopleDatePicker value={effTo} onChange={setEffTo} placeholder="Optional end date" /></div>
          <div className="flex flex-col gap-1.5"><Label>FTE %</Label><Input type="number" min={1} max={100} value={fte} onChange={(e) => setFte(e.target.value)} /></div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Work location tax branch</Label>
          <OrgLookupSelect value={branchRefId} onValueChange={setBranchRefId} options={branchOpts.options} placeholder="Default branch" emptyOptionValue="" emptyOptionLabel="Default branch" />
        </div>
        <div className="flex flex-col gap-1.5"><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      </form>
    </OrgResponsiveModal>
  )
}

export function WorkerEndAssignmentModal({
  open,
  assignment,
  isPending,
  onOpenChange,
  onEnd,
}: Readonly<{
  open: boolean
  assignment: PositionAssignmentDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onEnd: (refId: string, body: EndAssignmentBody) => Promise<unknown>
}>) {
  if (!open || !assignment) {
    return null
  }
  return (
    <EndAssignmentInner
      key={assignment.referenceId}
      assignment={assignment}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onEnd={onEnd}
    />
  )
}

function EndAssignmentInner({
  assignment,
  isPending,
  onOpenChange,
  onEnd,
}: Readonly<{
  assignment: PositionAssignmentDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onEnd: (refId: string, body: EndAssignmentBody) => Promise<unknown>
}>) {
  const [effTo, setEffTo] = React.useState(todayDateInputValue)
  const [reason, setReason] = React.useState("")

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effToUtc = fromDateInputValue(effTo)
    if (!effToUtc || isPending) {
      return
    }
    try {
      await onEnd(assignment.referenceId, {
        effectiveToUtc: effToUtc,
        reason: normalizeNullableText(reason),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title="End position assignment"
      description={`${assignment.positionCode} — ${assignment.positionTitle}`}
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="end-seat-form" variant="destructive" disabled={!effTo || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            End assignment
          </Button>
        </>
      }
    >
      <form id="end-seat-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5"><Label>End effective date *</Label><PeopleDatePicker value={effTo} onChange={setEffTo} clearable={false} /></div>
        <div className="flex flex-col gap-1.5"><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      </form>
    </OrgResponsiveModal>
  )
}
