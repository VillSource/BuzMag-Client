"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export type CalendarState = {
  month: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
  year: number
}

export type Status = {
  id: string
  name: string
  color: string
}

export type Feature = {
  id: string
  name: string
  startAt: Date
  endAt: Date
  status: Status
}

type CalendarContextProps = {
  locale: Intl.LocalesArgument
  startDay: number
  month: CalendarState["month"]
  year: number
  today: Date
  setMonth: (month: CalendarState["month"]) => void
  setYear: (year: number) => void
}

const CalendarContext = React.createContext<CalendarContextProps | null>(null)

export function useCalendarContext(): CalendarContextProps {
  const ctx = React.useContext(CalendarContext)
  if (!ctx) {
    throw new Error("Calendar components must be used within CalendarProvider.")
  }
  return ctx
}

export const useCalendarMonth = (): [
  CalendarState["month"],
  (month: CalendarState["month"]) => void,
] => {
  const { month, setMonth } = useCalendarContext()
  return [month, setMonth]
}

export const useCalendarYear = (): [number, (year: number) => void] => {
  const { year, setYear } = useCalendarContext()
  return [year, setYear]
}

export const monthsForLocale = (
  localeName: Intl.LocalesArgument,
  monthFormat: Intl.DateTimeFormatOptions["month"] = "long"
) => {
  const format = new Intl.DateTimeFormat(localeName, { month: monthFormat })
    .format
  return Array.from({ length: 12 }, (_, m) =>
    format(new Date(Date.UTC(2021, m, 2)))
  )
}

export const daysForLocale = (
  locale: Intl.LocalesArgument,
  startDay: number
) => {
  const weekdays: string[] = []
  const baseDate = new Date(2024, 0, startDay)
  for (let i = 0; i < 7; i += 1) {
    weekdays.push(
      new Intl.DateTimeFormat(locale, { weekday: "short" }).format(baseDate)
    )
    baseDate.setDate(baseDate.getDate() + 1)
  }
  return weekdays
}

export type CalendarProviderProps = {
  locale?: Intl.LocalesArgument
  startDay?: number
  month?: CalendarState["month"]
  year?: number
  onMonthChange?: (month: CalendarState["month"]) => void
  onYearChange?: (year: number) => void
  children: React.ReactNode
  className?: string
}

export const CalendarProvider = ({
  locale = "en-US",
  startDay = 0,
  month: controlledMonth,
  year: controlledYear,
  onMonthChange,
  onYearChange,
  children,
  className,
}: CalendarProviderProps) => {
  const [today] = React.useState(() => new Date())
  const [innerMonth, setInnerMonth] = React.useState<CalendarState["month"]>(
    () => today.getMonth() as CalendarState["month"]
  )
  const [innerYear, setInnerYear] = React.useState<number>(() =>
    today.getFullYear()
  )

  const month = controlledMonth ?? innerMonth
  const year = controlledYear ?? innerYear

  const setMonth = React.useCallback(
    (next: CalendarState["month"]) => {
      if (onMonthChange) onMonthChange(next)
      else setInnerMonth(next)
    },
    [onMonthChange]
  )

  const setYear = React.useCallback(
    (next: number) => {
      if (onYearChange) onYearChange(next)
      else setInnerYear(next)
    },
    [onYearChange]
  )

  const value = React.useMemo(
    () => ({ locale, startDay, month, year, today, setMonth, setYear }),
    [locale, startDay, month, year, today, setMonth, setYear]
  )

  return (
    <CalendarContext.Provider value={value}>
      <div className={cn("relative flex flex-col", className)}>{children}</div>
    </CalendarContext.Provider>
  )
}
