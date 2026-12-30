import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"
import type { ScheduleWorkerCostAllocationCommand } from "@/api/generated/types/ScheduleWorkerCostAllocationCommand"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useOrgCostCenterOptions } from "@/hooks/use-org-lookups"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export { WorkerEndCostModal } from "@/components/people/workers/worker-end-cost-modal"

interface SplitRow {
  id: string
  costCenterRefId: string
  percentage: string
}

function CostSplitLinesField({
  rows,
  options,
  onChangeRows,
}: Readonly<{
  rows: SplitRow[]
  options: UnifiedOptionItemDto[]
  onChangeRows: React.Dispatch<React.SetStateAction<SplitRow[]>>
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label>{tPeople("people.text_11f3b9f1f4")}</Label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            onChangeRows((p) => [
              ...p,
              { id: `r-${Date.now()}`, costCenterRefId: "", percentage: "0" },
            ])
          }
        >
          <PlusIcon />
          {tPeople("people.text_a147e4e01e")}
        </Button>
      </div>
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <OrgLookupSelect
              value={row.costCenterRefId}
              onValueChange={(v) =>
                onChangeRows((p) =>
                  p.map((x) => (x.id === row.id ? { ...x, costCenterRefId: v } : x))
                )
              }
              options={options}
              placeholder={tPeople("people.text_712a1d520e")}
            />
          </div>
          <Input
            type="number"
            min={1}
            max={100}
            className="w-24"
            value={row.percentage}
            onChange={(e) =>
              onChangeRows((p) =>
                p.map((x) => (x.id === row.id ? { ...x, percentage: e.target.value } : x))
              )
            }
          />
          {rows.length > 1 && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={tPeople("people.text_c54cf886e3")}
              onClick={() => onChangeRows((p) => p.filter((x) => x.id !== row.id))}
            >
              <Trash2Icon className="text-destructive" />
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}

export function WorkerScheduleCostModal({
  open,
  workRelationshipRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onSchedule,
}: Readonly<{
  open: boolean
  workRelationshipRefId: string
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSchedule: (body: ScheduleWorkerCostAllocationCommand) => Promise<unknown>
}>) {
  if (!open) {
    return null
  }
  return (
    <ScheduleCostInner
      workRelationshipRefId={workRelationshipRefId}
      legalEntityRefId={legalEntityRefId}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onSchedule={onSchedule}
    />
  )
}

function ScheduleCostInner({
  workRelationshipRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onSchedule,
}: Readonly<{
  workRelationshipRefId: string
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSchedule: (body: ScheduleWorkerCostAllocationCommand) => Promise<unknown>
}>) {
  const { t: tPeople } = useTranslation()

  const ccOpts = useOrgCostCenterOptions(legalEntityRefId)
  const [effFrom, setEffFrom] = React.useState(todayDateInputValue)
  const [effTo, setEffTo] = React.useState("")
  const [reason, setReason] = React.useState("")
  const [rows, setRows] = React.useState<SplitRow[]>([
    { id: "r-1", costCenterRefId: "", percentage: "100" },
  ])

  const totalPct = rows.reduce((sum, r) => sum + toSafeNumber(r.percentage, 0), 0)
  const allValid =
    rows.length > 0 &&
    rows.every((r) => r.costCenterRefId && toSafeNumber(r.percentage, 0) > 0) &&
    Math.abs(totalPct - 100) < 0.01 &&
    Boolean(effFrom)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effFromUtc = fromDateInputValue(effFrom)
    if (!allValid || !effFromUtc || isPending) {
      return
    }
    try {
      await onSchedule({
        workRelationshipRefId,
        effectiveFromUtc: effFromUtc,
        effectiveToUtc: fromDateInputValue(effTo),
        reason: normalizeNullableText(reason),
        lines: rows.map((r) => ({
          costCenterRefId: r.costCenterRefId,
          percentage: toSafeNumber(r.percentage, 0),
        })),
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
      title={tPeople("people.text_b6f6e88410")}
      description={tPeople("people.text_b668cc8c64")}
      desktopMaxWidthClass="sm:max-w-xl"
      footer={
        <ScheduleCostFooter
          allValid={allValid}
          isPending={isPending}
          totalPct={totalPct}
          onClose={() => onOpenChange(false)}
        />
      }
    >
      <form
        id="schedule-cost-form"
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_d0e71fd981")}</Label>
            <PeopleDatePicker value={effFrom} onChange={setEffFrom} clearable={false} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tPeople("people.text_07f1b26975")}</Label>
            <PeopleDatePicker
              value={effTo}
              onChange={setEffTo}
              placeholder={tPeople("people.text_ea72403842")}
            />
          </div>
        </div>
        <CostSplitLinesField rows={rows} options={ccOpts.options} onChangeRows={setRows} />
        <div className="flex flex-col gap-1.5">
          <Label>{tPeople("people.text_f219cc0614")}</Label>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </form>
    </OrgResponsiveModal>
  )
}

function ScheduleCostFooter({
  allValid,
  isPending,
  totalPct,
  onClose,
}: Readonly<{ allValid: boolean; isPending: boolean; totalPct: number; onClose: () => void }>) {
  const { t } = useTranslation()
  return (
    <>
      <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
        {t("people.text_77dfd2135f")}
      </Button>
      <Button type="submit" form="schedule-cost-form" disabled={!allValid || isPending}>
        {isPending && <Spinner className="size-3.5" />}
        {t("people.dynamic.scheduleSplit", { count: totalPct })}
      </Button>
    </>
  )
}
