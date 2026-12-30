import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, XCircleIcon } from "lucide-react"
import type { CostAllocationScheduleDto } from "@/api/generated/types/CostAllocationScheduleDto"
import type { WorkerEffectiveCostingDto } from "@/api/generated/types/WorkerEffectiveCostingDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import {
  WorkerEndCostModal,
  WorkerScheduleCostModal,
} from "@/components/people/workers/worker-costing-modals"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  usePeopleCostAllocationMutations,
  usePeopleWorkerCostingQueries,
} from "@/hooks/use-people-assignments-costing"
import { formatPeopleDate, toSafeNumber } from "@/lib/people/people-api-parsers"

function EffectiveCostingSection({
  effective,
}: Readonly<{
  effective: WorkerEffectiveCostingDto | undefined
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {tPeople("people.text_31c615a886")}
        </h3>
        {effective && (
          <Badge variant="secondary" className="text-[11px]">
            {effective.isFromCustomSchedule
              ? tPeople("people.conditional.keda392194f")
              : tPeople("people.conditional.k1cfe666b01")}
          </Badge>
        )}
      </div>
      {!effective || effective.allocations.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          {tPeople("peopleUi.workers.costing.emptyEffective")}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2 rounded-lg border p-3">
          {effective.allocations.map((line) => (
            <Badge key={line.costCenterRefId} variant="outline" className="font-mono text-xs">
              {line.costCenterCode ?? line.costCenterRefId}: {toSafeNumber(line.percentage)}%
            </Badge>
          ))}
        </div>
      )}
    </section>
  )
}

function CostSchedulesSection({
  schedules,
  onSchedule,
  onEnd,
}: Readonly<{
  schedules: CostAllocationScheduleDto[]
  onSchedule: () => void
  onEnd: (sch: CostAllocationScheduleDto) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {tPeople("people.text_c7df63a097")}
          {schedules.length})
        </h3>
        <Button size="sm" variant="outline" onClick={onSchedule}>
          <PlusIcon />
          {tPeople("people.text_e1cca39627")}
        </Button>
      </div>
      {schedules.length === 0 ? (
        <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          {tPeople("people.text_4a8602d702")}
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {schedules.map((sch) => (
            <div
              key={sch.referenceId}
              className="flex items-start justify-between gap-2 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium">
                    {formatPeopleDate(sch.effectiveFrom)} →{" "}
                    {sch.effectiveTo
                      ? formatPeopleDate(sch.effectiveTo)
                      : tPeople("people.conditional.open")}
                  </span>
                  {sch.isEffectiveAtEvaluatedTime && (
                    <Badge variant="default" className="text-[11px]">
                      {tPeople("people.text_b034605d10")}
                    </Badge>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {sch.lines.map((line) => (
                    <Badge
                      key={line.costCenterRefId}
                      variant="secondary"
                      className="font-mono text-[11px]"
                    >
                      {line.costCenterCode}: {toSafeNumber(line.percentage)}%
                    </Badge>
                  ))}
                </div>
              </div>
              {!sch.effectiveTo && (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={tPeople("people.text_5ccfbf0c42")}
                  onClick={() => onEnd(sch)}
                >
                  <XCircleIcon className="text-destructive" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export function WorkerCostingTab({
  workRelationshipRefId,
  legalEntityRefId,
}: Readonly<{
  workRelationshipRefId: string
  legalEntityRefId: string
}>) {
  const { t: tPeople } = useTranslation()

  const costing = usePeopleWorkerCostingQueries(workRelationshipRefId)
  const mutations = usePeopleCostAllocationMutations(workRelationshipRefId)

  const [scheduleOpen, setScheduleOpen] = React.useState(false)
  const [endTarget, setEndTarget] = React.useState<CostAllocationScheduleDto | null>(null)

  if (costing.isLoadingSchedules) {
    return (
      <div className="flex flex-col gap-5 p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-5 w-32 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-2 rounded-lg border p-3">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-8 w-36 rounded-md" />
          </div>
          <div className="divide-y rounded-lg border">
            {["c1", "c2"].map((key) => (
              <div key={key} className="flex items-start justify-between gap-2 px-3 py-2.5">
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-40" />
                  <div className="flex gap-1.5">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
                <Skeleton className="size-8 shrink-0 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (costing.isSchedulesError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_0d35fd5aa0")}
        description={tPeople("people.text_b3d4a5d981")}
        onRetry={costing.refetchAll}
      />
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-4">
        <EffectiveCostingSection effective={costing.effective} />
        <CostSchedulesSection
          schedules={costing.schedules}
          onSchedule={() => setScheduleOpen(true)}
          onEnd={setEndTarget}
        />
      </div>

      <WorkerScheduleCostModal
        open={scheduleOpen}
        workRelationshipRefId={workRelationshipRefId}
        legalEntityRefId={legalEntityRefId}
        isPending={mutations.isScheduling}
        onOpenChange={setScheduleOpen}
        onSchedule={mutations.scheduleCostAllocation}
      />
      <WorkerEndCostModal
        open={Boolean(endTarget)}
        schedule={endTarget}
        isPending={mutations.isEndingSchedule}
        onOpenChange={(n) => !n && setEndTarget(null)}
        onEnd={mutations.endCostSchedule}
      />
    </ScrollArea>
  )
}
