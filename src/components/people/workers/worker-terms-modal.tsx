import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t: tPeople } = useTranslation()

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
        noticePeriodDays: noticeDays.trim() ? toSafeNumber(noticeDays, 0) : null,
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
      title={tPeople("people.text_4ab9bb2e65")}
      description={`${worker.workerCode} — ${worker.fullName}`}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {tPeople("people.text_77dfd2135f")}
          </Button>
          <Button type="submit" form="worker-terms-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_6fae42f2c7")}
          </Button>
        </>
      }
    >
      <form
        id="worker-terms-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_816a23c505")}</Label>
            <OrgLookupSelect
              value={category}
              onValueChange={setCategory}
              options={categories.options}
              placeholder={tPeople("people.text_a3c686e711")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_fef2dd9409")}</Label>
            <PeopleDatePicker value={effectiveDate} onChange={setEffectiveDate} clearable={false} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_1033ced98b")}</Label>
            <PeopleDatePicker
              value={expectedEndDate}
              onChange={setExpectedEndDate}
              placeholder={tPeople("people.text_ea72403842")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_3afd92420c")}</Label>
            <Input
              type="number"
              min={0}
              value={noticeDays}
              onChange={(e) => setNoticeDays(e.target.value)}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isPrimary} onCheckedChange={(c) => setIsPrimary(Boolean(c))} />
          {tPeople("people.text_84226a9b24")}
        </label>
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_f219cc0614")}</Label>
          <Input
            placeholder={tPeople("people.text_ffb295b1f7")}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}
