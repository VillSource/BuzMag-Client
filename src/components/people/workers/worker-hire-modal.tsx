import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { HireWorkerCommand } from "@/api/generated/types/HireWorkerCommand"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import {
  WorkerHireFields,
  type HireWorkerFormState,
} from "@/components/people/workers/worker-hire-fields"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export interface WorkerHireModalProps {
  open: boolean
  defaultPersonRefId?: string
  defaultLegalEntityRefId?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onHire: (body: HireWorkerCommand) => Promise<unknown>
}

function isHireValid(form: HireWorkerFormState): boolean {
  const baseOk = [
    form.personRefId,
    form.legalEntityRefId,
    form.workerCode,
    form.workerType,
    form.engagementCategory,
    form.hireDate,
  ].every((v) => v.trim().length > 0)
  if (!baseOk) {
    return false
  }
  return !form.hasProbation || form.probationEndDate.trim().length > 0
}

function buildInitialHireState(personRefId: string, legalEntityRefId: string): HireWorkerFormState {
  return {
    personRefId,
    legalEntityRefId: legalEntityRefId === "all" ? "" : legalEntityRefId,
    workerCode: "",
    workerType: "Employee",
    engagementCategory: "FullTimePermanent",
    hireDate: todayDateInputValue(),
    hasProbation: false,
    probationEndDate: "",
    expectedEndDate: "",
    noticePeriodDays: "",
    isPrimaryRelationship: true,
    seedPositionRefId: "",
    seedFtePercentage: "100",
    seedTaxBranchRefId: "",
    seedCostCenterRefId: "",
    reason: "",
  }
}

function buildHirePayload(form: HireWorkerFormState, hireDateUtc: string): HireWorkerCommand {
  return {
    personRefId: form.personRefId,
    legalEntityRefId: form.legalEntityRefId,
    workerCode: form.workerCode.trim(),
    workerType: form.workerType,
    engagementCategory: form.engagementCategory,
    hireDateUtc,
    hasProbation: form.hasProbation,
    probationEndDateUtc: form.hasProbation ? fromDateInputValue(form.probationEndDate) : null,
    expectedEndDateUtc: fromDateInputValue(form.expectedEndDate),
    noticePeriodDays: form.noticePeriodDays.trim() ? toSafeNumber(form.noticePeriodDays, 0) : null,
    isPrimaryRelationship: form.isPrimaryRelationship,
    initialPrimaryPosition: form.seedPositionRefId
      ? {
          positionRefId: form.seedPositionRefId,
          ftePercentage: toSafeNumber(form.seedFtePercentage, 100),
          workLocationTaxBranchRefId: normalizeNullableText(form.seedTaxBranchRefId),
        }
      : null,
    initialCostAllocations: form.seedCostCenterRefId
      ? [{ costCenterRefId: form.seedCostCenterRefId, percentage: 100 }]
      : null,
    reason: normalizeNullableText(form.reason),
  }
}

function WorkerHireInner({
  defaultPersonRefId = "",
  defaultLegalEntityRefId = "",
  isPending,
  onOpenChange,
  onHire,
}: Readonly<Omit<WorkerHireModalProps, "open">>) {
  const { t: tPeople } = useTranslation()

  const [form, setForm] = React.useState<HireWorkerFormState>(() =>
    buildInitialHireState(defaultPersonRefId, defaultLegalEntityRefId)
  )
  const setField = <K extends keyof HireWorkerFormState>(key: K, val: HireWorkerFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  const canSubmit = isHireValid(form)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const hireDateUtc = fromDateInputValue(form.hireDate)
    if (!canSubmit || !hireDateUtc || isPending) {
      return
    }
    try {
      await onHire(buildHirePayload(form, hireDateUtc))
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title={tPeople("people.text_711da041ee")}
      description={tPeople("people.text_0763eb5959")}
      desktopMaxWidthClass="sm:max-w-2xl"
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
          <Button type="submit" form="people-hire-worker-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {tPeople("people.text_25a4defd37")}
          </Button>
        </>
      }
    >
      <form id="people-hire-worker-form" onSubmit={(e) => void handleSubmit(e)}>
        <WorkerHireFields form={form} onChange={setField} />
      </form>
    </OrgResponsiveModal>
  )
}

export function WorkerHireModal({ open, ...rest }: Readonly<WorkerHireModalProps>) {
  if (!open) {
    return null
  }
  return (
    <WorkerHireInner
      key={`${rest.defaultPersonRefId ?? ""}:${rest.defaultLegalEntityRefId ?? ""}`}
      {...rest}
    />
  )
}
