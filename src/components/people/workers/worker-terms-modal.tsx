import { WorkerReasonField } from "@/components/people/workers/worker-reason-field"
import { WorkerModalFooter } from "@/components/people/workers/worker-modal-footer"
import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { UpdateTermsBody } from "@/api/generated/types/UpdateTermsBody"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { usePeopleEngagementCategoryOptions } from "@/hooks/use-people-lookups"
import {
  fromDateInputValue,
  normalizeNullableText,
  toDateInputValue,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

function NoticeDaysField({
  value,
  onChange,
}: Readonly<{ value: string; onChange: (value: string) => void }>) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{t("people.text_3afd92420c")}</Label>
      <Input type="number" min={0} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function PrimaryRelationshipField({
  value,
  onChange,
}: Readonly<{ value: boolean; onChange: (value: boolean) => void }>) {
  const { t } = useTranslation()
  return (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox checked={value} onCheckedChange={(checked) => onChange(Boolean(checked))} />
      {t("people.text_84226a9b24")}
    </label>
  )
}

function TermsReasonField({
  value,
  onChange,
}: Readonly<{ value: string; onChange: (value: string) => void }>) {
  const { t } = useTranslation()
  return (
    <WorkerReasonField
      value={value}
      onChange={onChange}
      placeholder={t("people.text_ffb295b1f7")}
    />
  )
}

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
        <WorkerModalFooter
          form="worker-terms-form"
          pending={isPending}
          disabled={!canSubmit}
          onClose={() => onOpenChange(false)}
          submitKey="people.text_6fae42f2c7"
          destructive={false}
        />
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
          <NoticeDaysField value={noticeDays} onChange={setNoticeDays} />
        </div>
        <PrimaryRelationshipField value={isPrimary} onChange={setIsPrimary} />
        <TermsReasonField value={reason} onChange={setReason} />
      </form>
    </OrgResponsiveModal>
  )
}
