import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import {
  CalendarBody,
  CalendarDate,
  CalendarDatePagination,
  CalendarDatePicker,
  CalendarHeader,
  CalendarItem,
  CalendarMonthPicker,
  CalendarProvider,
  CalendarYearPicker,
  type CalendarState,
} from "@/components/kibo-ui/calendar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getOptionLabel, useRosterStatusOptions } from "@/hooks/use-time-attendance-options"
import { buildRosterCalendarFeatures, checkIsDayOff } from "@/lib/people/roster-calendar-features"
import { toIsoDateString } from "@/lib/people/time-attendance-helpers"

export interface WorkerMonthlyCalendarGridProps {
  year: number
  monthIndex: number
  onYearChange: (year: number) => void
  onMonthChange: (monthIndex: number) => void
  onJumpToday: () => void
  resolvedDays: EffectiveDayScheduleDto[]
  rosterEntries: ShiftRosterEntryDto[]
  shiftsById: Map<string, ShiftDefinitionDto>
  onSelectDay: (
    workDate: string,
    resolved?: EffectiveDayScheduleDto,
    roster?: ShiftRosterEntryDto
  ) => void
}

export function WorkerMonthlyCalendarGrid({
  year,
  monthIndex,
  onYearChange,
  onMonthChange,
  onJumpToday,
  resolvedDays,
  rosterEntries,
  shiftsById,
  onSelectDay,
}: Readonly<WorkerMonthlyCalendarGridProps>) {
  const { t: tPeople, i18n } = useTranslation()

  const rosterStatuses = useRosterStatusOptions()
  const [currentYear] = React.useState(() => new Date().getFullYear())

  const resolvedByDate = React.useMemo(
    () => new Map(resolvedDays.map((d) => [d.date.slice(0, 10), d])),
    [resolvedDays]
  )
  const rosterByDate = React.useMemo(
    () => new Map(rosterEntries.map((r) => [r.workDate.slice(0, 10), r])),
    [rosterEntries]
  )
  const features = React.useMemo(
    () => buildRosterCalendarFeatures({ resolvedDays, rosterByDate, shiftsById }),
    [resolvedDays, rosterByDate, shiftsById]
  )

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <div className="min-w-170">
        <CalendarProvider
          locale={i18n.resolvedLanguage === "th" ? "th-TH-u-ca-gregory" : "en-US"}
          startDay={1}
          month={monthIndex as CalendarState["month"]}
          year={year}
          onMonthChange={(m) => onMonthChange(m)}
          onYearChange={onYearChange}
        >
          <CalendarDate>
            <CalendarDatePicker>
              <CalendarMonthPicker />
              <CalendarYearPicker start={currentYear - 3} end={currentYear + 3} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-1 h-8"
                onClick={onJumpToday}
              >
                {tPeople("people.text_24345a1437")}
              </Button>
            </CalendarDatePicker>
            <CalendarDatePagination />
          </CalendarDate>
          <CalendarHeader />
          <CalendarBody
            features={features}
            onSelectDate={(date) => {
              const iso = toIsoDateString(date)
              onSelectDay(iso, resolvedByDate.get(iso), rosterByDate.get(iso))
            }}
            getDayClassName={(date) => {
              const iso = toIsoDateString(date)
              const resolved = resolvedByDate.get(iso)
              const roster = rosterByDate.get(iso)
              if (resolved?.isPublicHoliday) return "bg-rose-500/5"
              if (checkIsDayOff(roster, resolved)) return "bg-muted/20"
              return undefined
            }}
            renderDayBadge={(date) => {
              const roster = rosterByDate.get(toIsoDateString(date))
              if (!roster) return null
              const isPublished = roster.status === "PUBLISHED"
              return (
                <Badge
                  variant={isPublished ? "secondary" : "outline"}
                  className="h-4 px-1 text-[9px]"
                >
                  {getOptionLabel(rosterStatuses.labelMap, roster.status)}
                </Badge>
              )
            }}
            renderEmptyDay={() => (
              <span className={cn("text-[10px] text-muted-foreground/60")}>
                {tPeople("people.text_339bd1ec7e")}
              </span>
            )}
          >
            {({ feature }) => (
              <CalendarItem
                feature={feature}
                className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium"
              />
            )}
          </CalendarBody>
        </CalendarProvider>
      </div>
    </div>
  )
}
