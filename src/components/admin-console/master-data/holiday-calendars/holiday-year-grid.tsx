import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  buildMonthCells,
  formatHolidayTypeLabel,
  getHolidayDotClassName,
  getMonthName,
  getWeekdayShortLabels,
  HOLIDAY_TYPE_OPTIONS,
  indexHolidayEntriesByDate,
  MONTH_NAMES,
  toIsoDate,
} from "@/lib/master-data/holiday-calendar-helpers"

export interface HolidayYearGridProps {
  year: number
  entries: HolidayEntryDto[]
  onSelectDate: (isoDate: string, existing?: HolidayEntryDto) => void
}

function MiniMonthCard({
  year,
  monthIndex,
  entryMap,
  onSelectDate,
}: Readonly<{
  year: number
  monthIndex: number
  entryMap: Map<string, HolidayEntryDto>
  onSelectDate: (isoDate: string, existing?: HolidayEntryDto) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const weekdayLabels = getWeekdayShortLabels()
  const cellItems = buildMonthCells(year, monthIndex).map((day, pos) => ({
    day,
    key: day === null ? `blank-${monthIndex}-${pos}` : toIsoDate(year, monthIndex, day),
  }))

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <div className="text-xs font-semibold tracking-tight">{getMonthName(monthIndex)}</div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium text-muted-foreground">
        {weekdayLabels.map((label) => (
          <div key={label} className="py-0.5">
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {cellItems.map(({ day, key }) => {
          if (day === null) {
            return <div key={key} className="h-6" />
          }
          const iso = key
          const entry = entryMap.get(iso)
          const btn = (
            <button
              type="button"
              onClick={() => onSelectDate(iso, entry)}
              className={cn(
                "flex h-6 w-full items-center justify-center rounded text-[11px] tabular-nums transition-colors",
                entry
                  ? cn("font-semibold", getHolidayDotClassName(entry.holidayType))
                  : "text-foreground/80 hover:bg-muted"
              )}
            >
              {day}
            </button>
          )
          if (!entry) {
            return <React.Fragment key={iso}>{btn}</React.Fragment>
          }
          return (
            <Tooltip key={iso}>
              <TooltipTrigger render={btn} />
              <TooltipContent side="top" className="max-w-52">
                <div className="font-medium">{entry.name}</div>
                <div className="text-[11px] opacity-80">
                  {formatHolidayTypeLabel(entry.holidayType)} ·{" "}
                  {entry.isPaidByDefault
                    ? _adminOrgT("adminUi.masterData.holidayCalendars.entries.paid")
                    : _adminOrgT("adminUi.masterData.holidayCalendars.entries.unpaid")}
                </div>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}

export function HolidayYearGrid({ year, entries, onSelectDate }: Readonly<HolidayYearGridProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const entryMap = React.useMemo(() => indexHolidayEntriesByDate(entries), [entries])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {HOLIDAY_TYPE_OPTIONS.map((opt) => (
          <span key={opt.value} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", getHolidayDotClassName(opt.value))} />
            {formatHolidayTypeLabel(opt.value)}
          </span>
        ))}
        <span className="ml-auto text-[11px]">
          {_adminOrgT("adminConsole.text.kd76bcab838", {
            defaultValue: "Click any date to add or edit a holiday",
          })}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {MONTH_NAMES.map((monthName, monthIndex) => (
          <MiniMonthCard
            key={monthName}
            year={year}
            monthIndex={monthIndex}
            entryMap={entryMap}
            onSelectDate={onSelectDate}
          />
        ))}
      </div>
    </div>
  )
}
