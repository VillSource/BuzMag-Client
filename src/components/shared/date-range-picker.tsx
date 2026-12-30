import * as React from "react"
import { cn } from "cn"
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import { th } from "date-fns/locale"
import { CalendarIcon, XIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"

export interface DateRangePickerProps {
  fromDate: string
  toDate: string
  onChange: (next: { fromDate: string; toDate: string }) => void
  placeholder?: string
  ariaLabel?: string
  clearable?: boolean
  disabled?: boolean
  className?: string
  showPresets?: boolean
}

function parseIso(value: string): Date | undefined {
  if (!value.trim()) return undefined
  const parsed = parse(value.slice(0, 10), "yyyy-MM-dd", new Date())
  return isValid(parsed) ? parsed : undefined
}

function buildPresets(t: (key: string) => string): Array<{ label: string; range: DateRange }> {
  const today = new Date()
  const tomorrow = addDays(today, 1)
  return [
    { label: t("sharedUi.dateRangePicker.presets.today"), range: { from: today, to: today } },
    {
      label: t("sharedUi.dateRangePicker.presets.tomorrow"),
      range: { from: tomorrow, to: tomorrow },
    },
    {
      label: t("sharedUi.dateRangePicker.presets.thisWeek"),
      range: {
        from: startOfWeek(today, { weekStartsOn: 1 }),
        to: endOfWeek(today, { weekStartsOn: 1 }),
      },
    },
    {
      label: t("sharedUi.dateRangePicker.presets.next7Days"),
      range: { from: today, to: addDays(today, 6) },
    },
    {
      label: t("sharedUi.dateRangePicker.presets.thisMonth"),
      range: { from: startOfMonth(today), to: endOfMonth(today) },
    },
  ]
}

function RangeCalendarBody({
  selected,
  isMobile,
  showPresets,
  onApply,
}: Readonly<{
  selected: DateRange | undefined
  isMobile: boolean
  showPresets: boolean
  onApply: (range: DateRange | undefined) => void
}>) {
  const { t } = useTranslation()
  const presets = React.useMemo(() => buildPresets(t), [t])

  return (
    <div className="flex flex-col sm:flex-row">
      {showPresets && (
        <div className="flex flex-wrap gap-1 border-b p-2 sm:w-36 sm:flex-col sm:border-r sm:border-b-0">
          {presets.map((preset) => (
            <Button
              key={preset.label}
              type="button"
              size="xs"
              variant="ghost"
              className="justify-start font-normal"
              onClick={() => onApply(preset.range)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      )}
      <div className="p-1">
        <Calendar
          mode="range"
          selected={selected}
          defaultMonth={selected?.from}
          numberOfMonths={isMobile ? 1 : 2}
          onSelect={onApply}
        />
      </div>
    </div>
  )
}

function formatRangeLabel(
  selected: DateRange | undefined,
  placeholder: string,
  language?: string
): string {
  if (!selected?.from) return placeholder
  const locale = language === "th" ? th : undefined
  const fromStr = format(selected.from, "MMM d, yyyy", { locale })
  const toStr = selected.to ? format(selected.to, "MMM d, yyyy", { locale }) : fromStr
  return fromStr === toStr ? fromStr : `${fromStr} – ${toStr}`
}

function RangeClearButton({
  visible,
  onClear,
}: Readonly<{
  visible: boolean
  onClear: () => void
}>) {
  const { t } = useTranslation()
  if (!visible) return null
  return (
    <button
      type="button"
      aria-label={t("sharedUi.dateRangePicker.clear")}
      onClick={onClear}
      className="absolute right-1.5 flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <XIcon className="size-3" />
    </button>
  )
}

export function DateRangePicker({
  fromDate,
  toDate,
  onChange,
  placeholder,
  ariaLabel,
  clearable = true,
  disabled,
  className,
  showPresets = true,
}: Readonly<DateRangePickerProps>) {
  const { t, i18n } = useTranslation()
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  const resolvedPlaceholder = placeholder ?? t("sharedUi.dateRangePicker.pick")
  const selected = React.useMemo<DateRange | undefined>(() => {
    const from = parseIso(fromDate)
    const to = parseIso(toDate)
    return from ? { from, to: to ?? from } : undefined
  }, [fromDate, toDate])

  const handleApply = (range: DateRange | undefined) => {
    if (!range?.from) {
      onChange({ fromDate: "", toDate: "" })
      return
    }
    onChange({
      fromDate: format(range.from, "yyyy-MM-dd"),
      toDate: format(range.to ?? range.from, "yyyy-MM-dd"),
    })
  }

  const label = ariaLabel ?? resolvedPlaceholder
  const canClear = Boolean(clearable && selected && !disabled)
  const triggerButton = (
    <Button
      type="button"
      variant="outline"
      disabled={disabled}
      aria-label={label}
      className={cn(
        "h-8 w-full justify-start px-2.5 text-left font-normal",
        !selected && "text-muted-foreground",
        canClear && "pr-7"
      )}
    >
      <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">
        {formatRangeLabel(selected, resolvedPlaceholder, i18n.resolvedLanguage)}
      </span>
    </Button>
  )

  if (isMobile) {
    return (
      <div className={cn("relative flex items-center", className)}>
        {React.cloneElement(triggerButton, { onClick: () => setOpen(true) })}
        <RangeClearButton
          visible={canClear}
          onClear={() => onChange({ fromDate: "", toDate: "" })}
        />
        <Drawer open={open} onOpenChange={setOpen} swipeDirection="down" showSwipeHandle>
          <DrawerContent>
            <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
              <DrawerTitle>{label}</DrawerTitle>
            </DrawerHeader>
            <div className="flex justify-center overflow-y-auto p-3">
              <RangeCalendarBody
                selected={selected}
                isMobile
                showPresets={showPresets}
                onApply={handleApply}
              />
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    )
  }

  return (
    <div className={cn("relative flex items-center", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={triggerButton} />
        <PopoverContent align="start" className="w-auto p-0">
          <RangeCalendarBody
            selected={selected}
            isMobile={false}
            showPresets={showPresets}
            onApply={handleApply}
          />
        </PopoverContent>
      </Popover>
      <RangeClearButton visible={canClear} onClear={() => onChange({ fromDate: "", toDate: "" })} />
    </div>
  )
}
