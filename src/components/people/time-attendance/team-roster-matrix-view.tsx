import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useTeamWeeklyRosterQueries } from "@/hooks/use-people-roster"
import { getOptionLabel, useRosterEntryTypeOptions } from "@/hooks/use-time-attendance-options"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import {
  formatTimeShort,
  getWeekDates,
  getWeekStartMonday,
  WEEKDAY_SHORT_KEYS,
} from "@/lib/people/time-attendance-helpers"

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

function RosterMatrixCell({
  entry,
  shift,
  entryTypeLabels,
  onClick,
}: Readonly<{
  entry?: ShiftRosterEntryDto
  shift?: ShiftDefinitionDto
  entryTypeLabels: Record<string, string>
  onClick: () => void
}>) {
  const { t: tPeople } = useTranslation()

  let content: React.ReactNode = <span className="text-[10px] text-muted-foreground/40">+</span>
  if (shift) {
    content = (
      <>
        <span
          className="flex w-full items-center justify-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold text-white"
          style={{ backgroundColor: shift.colorHex || "#2563eb" }}
        >
          <span className="truncate">{shift.code}</span>
          {entry?.status !== "PUBLISHED" && (
            <span
              className="size-1.5 shrink-0 rounded-full bg-amber-300"
              title={tPeople("people.text_23d33e22ac")}
            />
          )}
        </span>
        <span className="mt-0.5 text-[9px] text-muted-foreground">
          {formatTimeShort(shift.startTime)}–{formatTimeShort(shift.endTime)}
        </span>
      </>
    )
  } else if (entry) {
    content = (
      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
        {getOptionLabel(entryTypeLabels, entry.entryType)}
      </span>
    )
  }

  return (
    <td className="p-1 text-center">
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-11 w-full flex-col items-center justify-center rounded-md border border-dashed border-transparent px-1.5 py-1 transition-colors hover:border-primary/40 hover:bg-muted/50"
      >
        {content}
      </button>
    </td>
  )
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
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-192 border-collapse text-xs">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="w-52 px-3 py-2.5 text-left font-semibold">
                {tPeople("people.text_99edd8c8e6")}
              </th>
              {weekDates.map((iso, idx) => (
                <th key={iso} className="px-2 py-2.5 text-center font-medium text-muted-foreground">
                  <div>{tPeople(WEEKDAY_SHORT_KEYS[idx])}</div>
                  <div className="font-mono text-[10px]">{iso.slice(5)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredWorkers.map((worker) => {
              const byDate = new Map(
                (rosterByEmployee.get(worker.value) ?? []).map((e) => [e.workDate.slice(0, 10), e])
              )
              return (
                <tr key={worker.value} className="hover:bg-muted/20">
                  <td className="max-w-52 truncate px-3 py-2 font-medium">{worker.label}</td>
                  {weekDates.map((iso) => {
                    const entry = byDate.get(iso)
                    const shift = entry?.shiftDefinitionRefId
                      ? shiftsById.get(entry.shiftDefinitionRefId)
                      : undefined
                    return (
                      <RosterMatrixCell
                        key={iso}
                        entry={entry}
                        shift={shift}
                        entryTypeLabels={entryTypes.labelMap}
                        onClick={() => onSelectCell(worker.value, worker.label, iso, entry)}
                      />
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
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
