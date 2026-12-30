"use client"

import * as React from "react"
import { useTranslation } from "react-i18next"
import { Check, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDown } from "lucide-react"
import {
  monthsForLocale,
  useCalendarContext,
  useCalendarMonth,
  useCalendarYear,
  type CalendarState,
} from "@/components/kibo-ui/calendar/calendar-context"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type ComboboxProps = {
  value: string
  setValue: (value: string) => void
  data: { value: string; label: string }[]
  labels: { button: string; empty: string; search: string }
  className?: string
}

const CalendarCombobox = ({ value, setValue, data, labels, className }: ComboboxProps) => {
  const [open, setOpen] = React.useState(false)
  const selectedLabel = value ? data.find((item) => item.value === value)?.label : labels.button

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-expanded={open}
            className={cn("h-8 w-36 justify-between capitalize", className)}
            size="sm"
            variant="outline"
          >
            <span className="truncate">{selectedLabel}</span>
            <ChevronsUpDown className="ml-1 size-3.5 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent align="start" className="w-40 p-0">
        <Command
          filter={(itemVal, search) => {
            const label = data.find((item) => item.value === itemVal)?.label
            return label?.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
          }}
        >
          <CommandInput placeholder={labels.search} />
          <CommandList>
            <CommandEmpty>{labels.empty}</CommandEmpty>
            <CommandGroup>
              {data.map((item) => (
                <CommandItem
                  className="capitalize"
                  key={item.value}
                  value={item.value}
                  onSelect={(currentValue) => {
                    if (currentValue) setValue(currentValue)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 size-3.5",
                      value === item.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export const CalendarDatePicker = ({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) => <div className={cn("flex items-center gap-1", className)}>{children}</div>

export const CalendarMonthPicker = ({ className }: { className?: string }) => {
  const { t } = useTranslation()
  const [month, setMonth] = useCalendarMonth()
  const { locale } = useCalendarContext()

  const monthData = React.useMemo(
    () =>
      monthsForLocale(locale).map((label, index) => ({
        value: index.toString(),
        label,
      })),
    [locale]
  )

  return (
    <CalendarCombobox
      className={className}
      data={monthData}
      labels={{
        button: t("sharedUi.calendar.selectMonth"),
        empty: t("sharedUi.calendar.noMonthFound"),
        search: t("sharedUi.calendar.searchMonth"),
      }}
      setValue={(value) => setMonth(Number.parseInt(value, 10) as CalendarState["month"])}
      value={month.toString()}
    />
  )
}

export const CalendarYearPicker = ({
  className,
  start,
  end,
}: {
  className?: string
  start: number
  end: number
}) => {
  const { t } = useTranslation()
  const [year, setYear] = useCalendarYear()
  const data = React.useMemo(
    () =>
      Array.from({ length: end - start + 1 }, (_, i) => ({
        value: (start + i).toString(),
        label: (start + i).toString(),
      })),
    [end, start]
  )

  return (
    <CalendarCombobox
      className={cn("w-24", className)}
      data={data}
      labels={{
        button: t("sharedUi.calendar.selectYear"),
        empty: t("sharedUi.calendar.noYearFound"),
        search: t("sharedUi.calendar.searchYear"),
      }}
      setValue={(value) => setYear(Number.parseInt(value, 10))}
      value={year.toString()}
    />
  )
}

export const CalendarDatePagination = ({ className }: { className?: string }) => {
  const { t } = useTranslation()
  const [month, setMonth] = useCalendarMonth()
  const [year, setYear] = useCalendarYear()

  const handlePreviousMonth = React.useCallback(() => {
    if (month === 0) {
      setMonth(11)
      setYear(year - 1)
    } else {
      setMonth((month - 1) as CalendarState["month"])
    }
  }, [month, year, setMonth, setYear])

  const handleNextMonth = React.useCallback(() => {
    if (month === 11) {
      setMonth(0)
      setYear(year + 1)
    } else {
      setMonth((month + 1) as CalendarState["month"])
    }
  }, [month, year, setMonth, setYear])

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button
        type="button"
        onClick={handlePreviousMonth}
        size="icon-sm"
        variant="outline"
        aria-label={t("sharedUi.calendar.previousMonth")}
      >
        <ChevronLeftIcon className="size-4" />
      </Button>
      <Button
        type="button"
        onClick={handleNextMonth}
        size="icon-sm"
        variant="outline"
        aria-label={t("sharedUi.calendar.nextMonth")}
      >
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  )
}

export const CalendarDate = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => (
  <div
    className={cn(
      "flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5",
      className
    )}
  >
    {children}
  </div>
)
