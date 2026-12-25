"use client"

import * as React from "react"
import { getDay, getDaysInMonth, isSameDay } from "date-fns"
import {
  CalendarProvider,
  useCalendarContext,
  type CalendarState,
  type Feature,
  type Status,
} from "@/components/kibo-ui/calendar/calendar-context"
import {
  CalendarDate,
  CalendarDatePagination,
  CalendarDatePicker,
  CalendarMonthPicker,
  CalendarYearPicker,
} from "@/components/kibo-ui/calendar/calendar-controls"
import { cn } from "@/lib/utils"

export type CalendarHeaderProps = {
  className?: string
}

export const CalendarHeader = ({ className }: CalendarHeaderProps) => {
  const { locale, startDay } = useCalendarContext()
  const daysData = React.useMemo(() => {
    const weekdays: string[] = []
    const baseDate = new Date(2024, 0, startDay)
    for (let i = 0; i < 7; i += 1) {
      weekdays.push(
        new Intl.DateTimeFormat(locale, { weekday: "short" }).format(baseDate)
      )
      baseDate.setDate(baseDate.getDate() + 1)
    }
    return weekdays
  }, [locale, startDay])

  return (
    <div className={cn("grid flex-grow grid-cols-7", className)}>
      {daysData.map((day) => (
        <div
          className="border-b bg-muted/30 px-2 py-2 text-right text-xs font-medium text-muted-foreground"
          key={day}
        >
          {day}
        </div>
      ))}
    </div>
  )
}

export type CalendarItemProps = {
  feature: Feature
  className?: string
}

export const CalendarItem = React.memo(
  ({ feature, className }: CalendarItemProps) => (
    <div className={cn("flex items-center gap-1.5 text-xs", className)}>
      <div
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: feature.status.color }}
      />
      <span className="truncate">{feature.name}</span>
    </div>
  )
)
CalendarItem.displayName = "CalendarItem"

export type CalendarBodyProps = {
  features: Feature[]
  children: (props: { feature: Feature }) => React.ReactNode
  onSelectDate?: (date: Date) => void
  getDayClassName?: (date: Date, features: Feature[]) => string | undefined
  renderDayBadge?: (date: Date, features: Feature[]) => React.ReactNode
  renderEmptyDay?: (date: Date) => React.ReactNode
  className?: string
}

function CalendarDayCell({
  day,
  year,
  month,
  today,
  dayFeatures,
  children,
  onSelectDate,
  getDayClassName,
  renderDayBadge,
  renderEmptyDay,
}: {
  day: number
  year: number
  month: number
  today: Date
  dayFeatures: Feature[]
  children: (props: { feature: Feature }) => React.ReactNode
  onSelectDate?: (date: Date) => void
  getDayClassName?: (date: Date, features: Feature[]) => string | undefined
  renderDayBadge?: (date: Date, features: Feature[]) => React.ReactNode
  renderEmptyDay?: (date: Date) => React.ReactNode
}) {
  const date = React.useMemo(
    () => new Date(year, month, day),
    [year, month, day]
  )
  const isToday = isSameDay(date, today)
  const extraClass = getDayClassName?.(date, dayFeatures)

  const content = (
    <>
      <div className="flex w-full items-center justify-between gap-1">
        <span
          className={cn(
            "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
            isToday && "bg-primary text-primary-foreground"
          )}
        >
          {day}
        </span>
        {renderDayBadge?.(date, dayFeatures)}
      </div>
      <div className="mt-1 flex w-full flex-col gap-1">
        {dayFeatures.slice(0, 3).map((feature) => (
          <React.Fragment key={feature.id}>
            {children({ feature })}
          </React.Fragment>
        ))}
        {dayFeatures.length === 0 && renderEmptyDay?.(date)}
        {dayFeatures.length > 3 && (
          <span className="block px-1 text-[10px] text-muted-foreground">
            +{dayFeatures.length - 3} more
          </span>
        )}
      </div>
    </>
  )

  if (onSelectDate) {
    return (
      <button
        type="button"
        onClick={() => onSelectDate(date)}
        className={cn(
          "flex min-h-24 w-full flex-col items-start p-2 text-left transition-colors hover:bg-muted/50",
          extraClass
        )}
      >
        {content}
      </button>
    )
  }

  return (
    <div
      className={cn(
        "flex min-h-24 w-full flex-col items-start p-2 text-left",
        extraClass
      )}
    >
      {content}
    </div>
  )
}

export const CalendarBody = ({
  features,
  children,
  onSelectDate,
  getDayClassName,
  renderDayBadge,
  renderEmptyDay,
  className,
}: CalendarBodyProps) => {
  const { month, year, startDay, today } = useCalendarContext()
  const currentMonthDate = new Date(year, month, 1)
  const daysInMonth = getDaysInMonth(currentMonthDate)
  const firstDay = (getDay(currentMonthDate) - startDay + 7) % 7
  const daysInPrevMonth = getDaysInMonth(new Date(year, month - 1, 1))

  const leadingDays = Array.from(
    { length: firstDay },
    (_, i) => daysInPrevMonth - firstDay + 1 + i
  )
  const currentDays = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const trailingCount = (7 - ((firstDay + daysInMonth) % 7)) % 7
  const trailingDays = Array.from({ length: trailingCount }, (_, i) => i + 1)

  const featuresByDay = React.useMemo(() => {
    const map = new Map<number, Feature[]>()
    for (let d = 1; d <= daysInMonth; d += 1) {
      const target = new Date(year, month, d)
      map.set(
        d,
        features.filter((f) => isSameDay(new Date(f.endAt), target))
      )
    }
    return map
  }, [daysInMonth, features, month, year])

  return (
    <div
      className={cn(
        "grid flex-grow grid-cols-7 divide-x divide-y border-b",
        className
      )}
    >
      {leadingDays.map((day) => (
        <div
          key={`prev-${day}`}
          className="min-h-24 bg-muted/20 p-2 text-xs text-muted-foreground/60"
        >
          {day}
        </div>
      ))}
      {currentDays.map((day) => (
        <CalendarDayCell
          key={`curr-${day}`}
          day={day}
          year={year}
          month={month}
          today={today}
          dayFeatures={featuresByDay.get(day) ?? []}
          onSelectDate={onSelectDate}
          getDayClassName={getDayClassName}
          renderDayBadge={renderDayBadge}
          renderEmptyDay={renderEmptyDay}
        >
          {children}
        </CalendarDayCell>
      ))}
      {trailingDays.map((day) => (
        <div
          key={`next-${day}`}
          className="min-h-24 bg-muted/20 p-2 text-xs text-muted-foreground/60"
        >
          {day}
        </div>
      ))}
    </div>
  )
}

export {
  CalendarDate,
  CalendarDatePagination,
  CalendarDatePicker,
  CalendarMonthPicker,
  CalendarProvider,
  CalendarYearPicker,
  type CalendarState,
  type Feature,
  type Status,
}
