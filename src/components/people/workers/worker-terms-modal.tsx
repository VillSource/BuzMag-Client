import * as React from "react"
import type { UpdateTermsBody } from "@/api/generated/types/UpdateTermsBody"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { usePeopleEngagementCategoryOptions } from "@/hooks/use-people-lookups"
import {
  fromDateInputValue,
  normalizeNullableText,
  toDateInputValue,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export function WorkerTermsModal({
  open,
  worker,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  open: boolean
  worker: WorkRelationshipDetailDto | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (refId: string, body: UpdateTermsBody) => Promise<unknown>
}>) {
  if (!open || !worker) {
    return null
  }
  return (
    <WorkerTermsInner
      key={worker.referenceId}
      worker={worker}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSave={onSave}
    />
  )
}

function WorkerTermsInner({
  worker,
  isPending,
  onOpenChange,
  onSave,
}: Readonly<{
  worker: WorkRelationshipDetailDto
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSave: (refId: string, body: UpdateTermsBody) => Promise<unknown>
}>) {
  const categories = usePeopleEngagementCategoryOptions()
  const [category, setCategory] = React.useState(worker.engagementCategory)
  const [effectiveDate, setEffectiveDate] = React.useState(todayDateInputValue)
  const [expectedEndDate, setExpectedEndDate] = React.useState(() =>
    toDateInputValue(worker.expectedEndDate)
  )
  const [noticeDays, setNoticeDays] = React.useState(() =>
    worker.noticePeriodDays === null ? "" : String(worker.noticePeriodDays)
  )
  const [isPrimary, setIsPrimary] = React.useState(worker.isPrimaryRelationship)
  const [reason, setReason] = React.useState("")

  const canSubmit = Boolean(category.trim() && effectiveDate.trim())

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effUtc = fromDateInputValue(effectiveDate)
    if (!canSubmit || !effUtc || isPending) {
      return
    }
    try {
      await onSave(worker.referenceId, {
        engagementCategory: category,
        effectiveDateUtc: effUtc,
        expectedEndDateUtc: fromDateInputValue(expectedEndDate),
        noticePeriodDays: noticeDays.trim()
          ? toSafeNumber(noticeDays, 0)
          : null,
        isPrimaryRelationship: isPrimary,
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
      title="Edit engagement terms"
      description={`${worker.workerCode} — ${worker.fullName}`}
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="worker-terms-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Save terms
          </Button>
        </>
      }
    >
      <form id="worker-terms-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>Engagement category *</Label>
            <OrgLookupSelect value={category} onValueChange={setCategory} options={categories.options} placeholder="Category" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Effective date *</Label>
            <PeopleDatePicker value={effectiveDate} onChange={setEffectiveDate} clearable={false} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>Expected end date</Label>
            <PeopleDatePicker value={expectedEndDate} onChange={setExpectedEndDate} placeholder="Optional end date" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Notice period (days)</Label>
            <Input type="number" min={0} value={noticeDays} onChange={(e) => setNoticeDays(e.target.value)} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isPrimary} onCheckedChange={(c) => setIsPrimary(Boolean(c))} />
          Primary company relationship
        </label>
        <div className="flex flex-col gap-1.5">
          <Label>Reason</Label>
          <Input placeholder="Optional change note" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
