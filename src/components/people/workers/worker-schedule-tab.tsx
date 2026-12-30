import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { CalendarIcon, ExternalLinkIcon } from "lucide-react"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useHolidayCalendarDetail } from "@/hooks/use-master-data-holiday-calendars"
import {
  useEmployeeHolidayCalendarIdQuery,
  useEmployeeResolvedScheduleQuery,
  useEmployeeScheduleAssignmentsQuery,
} from "@/hooks/use-people-roster"
import { getOptionLabel, useEffectiveDayTypeOptions } from "@/hooks/use-time-attendance-options"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { formatTimeShort, getMonthRange } from "@/lib/people/time-attendance-helpers"

function AssignmentsList({
  items,
  isLoading,
  isError,
  error,
  onRetry,
}: Readonly<{
  items: EmployeeScheduleAssignmentDto[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) return <Skeleton className="h-16 w-full rounded-lg" />
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_fdbab3de86")}
        description={formatOrgError(error, tPeople("peopleUi.shared.loadErrorPermissions"))}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
        {tPeople("people.text_238cf4e846")}
      </div>
    )
  }
  return (
    <div className="divide-y rounded-lg border">
      {items.map((item) => (
        <div
          key={item.refId}
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
        >
          <span className="font-medium">
            {item.workScheduleTemplateCode} — {item.workScheduleTemplateName}
          </span>
          <span className="text-muted-foreground">
            {item.effectiveFrom.slice(0, 10)} →{" "}
            {item.effectiveTo?.slice(0, 10) || tPeople("people.conditional.ongoing")}
          </span>
        </div>
      ))}
    </div>
  )
}

function UpcomingDaysList({
  days,
  isLoading,
  isError,
  error,
  onRetry,
}: Readonly<{
  days: EffectiveDayScheduleDto[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}>) {
  const { t: tPeople } = useTranslation()

  const dayTypes = useEffectiveDayTypeOptions()
  if (isLoading) return <Skeleton className="h-24 w-full rounded-lg" />
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_235e12f743")}
        description={formatOrgError(error, tPeople("peopleUi.shared.loadErrorPermissions"))}
        onRetry={onRetry}
      />
    )
  }
  if (days.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
        {tPeople("people.text_4e6a997e6f")}
      </div>
    )
  }
  return (
    <div className="divide-y rounded-lg border">
      {days.slice(0, 14).map((d) => (
        <div key={d.date} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
          <span className="font-mono">{d.date.slice(0, 10)}</span>
          <div className="flex items-center gap-1.5">
            {d.isPublicHoliday && (
              <Badge variant="outline" className="h-4 text-[10px]">
                {d.holidayName || tPeople("peopleUi.roster.calendar.holiday")}
              </Badge>
            )}
            <span className="text-muted-foreground">
              {d.startTime
                ? `${formatTimeShort(d.startTime)}–${formatTimeShort(d.endTime)}`
                : getOptionLabel(dayTypes.labelMap, d.dayType)}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function WorkerScheduleTab({
  workRelationshipRefId,
}: Readonly<{ workRelationshipRefId: string }>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const [range] = React.useState(() => {
    const d = new Date()
    return getMonthRange(d.getFullYear(), d.getMonth())
  })
  const assignmentsQuery = useEmployeeScheduleAssignmentsQuery(workRelationshipRefId)
  const resolvedQuery = useEmployeeResolvedScheduleQuery({
    employeeId: workRelationshipRefId,
    fromDate: range.fromDate,
    toDate: range.toDate,
  })
  const calIdQuery = useEmployeeHolidayCalendarIdQuery(workRelationshipRefId)
  const calDetail = useHolidayCalendarDetail(calIdQuery.data ?? null)

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarIcon className="size-3.5" />
            <span>
              {tPeople("people.text_f4952de001")}{" "}
              <strong>
                {calDetail.data
                  ? `${calDetail.data.code} — ${calDetail.data.name}`
                  : tPeople("peopleUi.workers.schedule.notAssigned")}
              </strong>
            </span>
          </div>
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              void navigate({ to: "/people/roster", search: { employeeId: workRelationshipRefId } })
            }
          >
            <ExternalLinkIcon className="size-3" />
            {tPeople("people.text_cac84c2e53")}
          </Button>
        </div>
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {tPeople("people.text_b731564f29")}
          </h4>
          <AssignmentsList
            items={assignmentsQuery.data ?? []}
            isLoading={assignmentsQuery.isLoading}
            isError={assignmentsQuery.isError}
            error={assignmentsQuery.error}
            onRetry={() => void assignmentsQuery.refetch()}
          />
        </section>
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {tPeople("people.text_a3463228f6")}
            {range.fromDate} → {range.toDate})
          </h4>
          <UpcomingDaysList
            days={resolvedQuery.data ?? []}
            isLoading={resolvedQuery.isLoading}
            isError={resolvedQuery.isError}
            error={resolvedQuery.error}
            onRetry={() => void resolvedQuery.refetch()}
          />
        </section>
      </div>
    </ScrollArea>
  )
}
