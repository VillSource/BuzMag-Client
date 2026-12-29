import { useTranslation } from "react-i18next"
import * as React from "react"
import { CalendarIcon } from "lucide-react"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { EmployeeScheduleAssignmentDto } from "@/api/generated/types/EmployeeScheduleAssignmentDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { AssignmentsSection } from "@/components/people/time-attendance/worker-schedule-assignments-section"
import { WorkerMonthlyCalendarGrid } from "@/components/people/time-attendance/worker-monthly-calendar-grid"
import { OptionSelect } from "@/components/shared/option-select"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useHolidayCalendarDetail } from "@/hooks/use-master-data-holiday-calendars"
import {
  useEmployeeHolidayCalendarIdQuery,
  useEmployeeResolvedScheduleQuery,
  useEmployeeRosterRangeQuery,
  useEmployeeScheduleAssignmentsQuery,
} from "@/hooks/use-people-roster"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { getMonthRange } from "@/lib/people/time-attendance-helpers"

export interface WorkerScheduleCalendarViewProps {
  employeeId: string | null
  workerOptions: UnifiedOptionItemDto[]
  shiftsById: Map<string, ShiftDefinitionDto>
  onEmployeeChange: (id: string | null) => void
  onAddAssignment: () => void
  onEditAssignment: (assignment: EmployeeScheduleAssignmentDto) => void
  onDeleteAssignment: (assignment: EmployeeScheduleAssignmentDto) => void
  onSelectDay: (
    employeeId: string,
    workDate: string,
    resolved?: EffectiveDayScheduleDto,
    roster?: ShiftRosterEntryDto
  ) => void
}

function CalendarViewport({
  employeeId,
  year,
  monthIndex,
  onYearChange,
  onMonthChange,
  onJumpToday,
  resolvedQuery,
  rosterQuery,
  shiftsById,
  onSelectDay,
}: Readonly<{
  employeeId: string | null
  year: number
  monthIndex: number
  onYearChange: (year: number) => void
  onMonthChange: (monthIndex: number) => void
  onJumpToday: () => void
  resolvedQuery: ReturnType<typeof useEmployeeResolvedScheduleQuery>
  rosterQuery: ReturnType<typeof useEmployeeRosterRangeQuery>
  shiftsById: Map<string, ShiftDefinitionDto>
  onSelectDay: (
    employeeId: string,
    workDate: string,
    resolved?: EffectiveDayScheduleDto,
    roster?: ShiftRosterEntryDto
  ) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (!employeeId) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        {tPeople("people.text_270744a453")}
      </div>
    )
  }
  if (resolvedQuery.isLoading || rosterQuery.isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />
  }
  if (resolvedQuery.isError || rosterQuery.isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_14f410596c")}
        description={formatOrgError(
          resolvedQuery.error ?? rosterQuery.error,
          "Failed to load schedule or roster for this worker."
        )}
        onRetry={() => {
          void resolvedQuery.refetch()
          void rosterQuery.refetch()
        }}
      />
    )
  }
  return (
    <WorkerMonthlyCalendarGrid
      year={year}
      monthIndex={monthIndex}
      onYearChange={onYearChange}
      onMonthChange={onMonthChange}
      onJumpToday={onJumpToday}
      resolvedDays={resolvedQuery.data ?? []}
      rosterEntries={rosterQuery.data ?? []}
      shiftsById={shiftsById}
      onSelectDay={(date, resolved, roster) => onSelectDay(employeeId, date, resolved, roster)}
    />
  )
}

export function WorkerScheduleCalendarView(props: Readonly<WorkerScheduleCalendarViewProps>) {
  const { t: tPeople } = useTranslation()

  const { employeeId, workerOptions, shiftsById } = props
  const [cursor, setCursor] = React.useState(() => {
    const d = new Date()
    return { year: d.getFullYear(), monthIndex: d.getMonth() }
  })
  const range = React.useMemo(
    () => getMonthRange(cursor.year, cursor.monthIndex),
    [cursor.year, cursor.monthIndex]
  )

  const assignmentsQuery = useEmployeeScheduleAssignmentsQuery(employeeId)
  const resolvedQuery = useEmployeeResolvedScheduleQuery({
    employeeId,
    fromDate: range.fromDate,
    toDate: range.toDate,
  })
  const rosterQuery = useEmployeeRosterRangeQuery({
    employeeId,
    fromDate: range.fromDate,
    toDate: range.toDate,
  })
  const calIdQuery = useEmployeeHolidayCalendarIdQuery(employeeId)
  const calDetail = useHolidayCalendarDetail(calIdQuery.data ?? null)

  const jumpToday = () => {
    const d = new Date()
    setCursor({ year: d.getFullYear(), monthIndex: d.getMonth() })
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <PeopleLegalEntityFilter className="w-44" />
            <div className="w-64 sm:w-72">
              <OptionSelect
                value={employeeId}
                onChange={(v) => props.onEmployeeChange(v)}
                options={workerOptions}
                filterLocally
                clearable={false}
                placeholder={tPeople("people.text_852ebe7116")}
                title={tPeople("people.text_949a892d2f")}
              />
            </div>
            {calDetail.data && (
              <Badge variant="outline" className="gap-1.5 py-1">
                <CalendarIcon className="size-3" />
                {calDetail.data.code} — {calDetail.data.name}
              </Badge>
            )}
          </div>
        </div>
        <CalendarViewport
          employeeId={employeeId}
          year={cursor.year}
          monthIndex={cursor.monthIndex}
          onYearChange={(year) => setCursor((prev) => ({ ...prev, year }))}
          onMonthChange={(monthIndex) => setCursor((prev) => ({ ...prev, monthIndex }))}
          onJumpToday={jumpToday}
          resolvedQuery={resolvedQuery}
          rosterQuery={rosterQuery}
          shiftsById={shiftsById}
          onSelectDay={props.onSelectDay}
        />
        {employeeId && (
          <AssignmentsSection
            items={assignmentsQuery.data ?? []}
            isLoading={assignmentsQuery.isLoading}
            isError={assignmentsQuery.isError}
            error={assignmentsQuery.error}
            onRetry={() => void assignmentsQuery.refetch()}
            onAdd={props.onAddAssignment}
            onEdit={props.onEditAssignment}
            onDelete={props.onDeleteAssignment}
          />
        )}
      </div>
    </ScrollArea>
  )
}
