import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { RosterMatrixTable } from "@/components/people/time-attendance/team-roster-matrix-parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useTeamWeeklyRosterQueries } from "@/hooks/use-people-roster"
import { useRosterEntryTypeOptions } from "@/hooks/use-time-attendance-options"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { getWeekDates, getWeekStartMonday } from "@/lib/people/time-attendance-helpers"

export interface TeamRosterMatrixViewProps {
  workerOptions: UnifiedOptionItemDto[]
  shiftsById: Map<string, ShiftDefinitionDto>
  onSelectCell: (
    employeeId: string,
    employeeName: string,
    workDate: string,
    roster?: ShiftRosterEntryDto
  ) => void
}

export function TeamRosterMatrixView({
  workerOptions,
  shiftsById,
  onSelectCell,
}: Readonly<TeamRosterMatrixViewProps>) {
  const { t: tPeople } = useTranslation()

  const [search, setSearch] = React.useState("")
  const entryTypes = useRosterEntryTypeOptions()
  const [weekStart, setWeekStart] = React.useState(() => getWeekStartMonday(new Date()))
  const weekDates = React.useMemo(() => getWeekDates(weekStart), [weekStart])
  const filteredWorkers = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = q ? workerOptions.filter((w) => w.label.toLowerCase().includes(q)) : workerOptions
    return list.slice(0, 25)
  }, [workerOptions, search])

  const { rosterByEmployee, isLoading, firstError, refetchAll } = useTeamWeeklyRosterQueries({
    employeeIds: filteredWorkers.map((w) => w.value),
    fromDate: weekDates[0],
    toDate: weekDates[6],
  })

  const stepWeek = (deltaDays: number) => {
    setWeekStart(
      (prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + deltaDays)
    )
  }

  let body: React.ReactNode
  if (filteredWorkers.length === 0) {
    body = (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        {tPeople("people.text_7ac01a4b31")}
      </div>
    )
  } else if (isLoading) {
    body = <Skeleton className="h-72 w-full rounded-xl" />
  } else if (firstError) {
    body = (
      <OrgErrorState
        title={tPeople("people.text_003d540e30")}
        description={formatOrgError(firstError, tPeople("peopleUi.roster.teamLoadError"))}
        onRetry={refetchAll}
      />
    )
  } else {
    body = (
      <RosterMatrixTable
        workers={filteredWorkers}
        weekDates={weekDates}
        rosterByEmployee={rosterByEmployee}
        shiftsById={shiftsById}
        entryTypeLabels={entryTypes.labelMap}
        onSelectCell={onSelectCell}
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <PeopleLegalEntityFilter className="w-44" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tPeople("people.text_33225141b9")}
            className="w-52 sm:w-64"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setWeekStart(getWeekStartMonday(new Date()))}
          >
            {tPeople("people.text_4e68dca8ab")}
          </Button>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => stepWeek(-7)}>
            <ChevronLeftIcon className="size-4" />
          </Button>
          <span className="min-w-44 text-center text-xs font-semibold tabular-nums">
            {weekDates[0]} → {weekDates[6]}
          </span>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => stepWeek(7)}>
            <ChevronRightIcon className="size-4" />
          </Button>
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">{body}</div>
      </ScrollArea>
    </div>
  )
}
