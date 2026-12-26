import * as React from "react"
import { cn } from "cn"
import { format, isValid, parse } from "date-fns"
import { CalendarIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"

export interface DatePickerProps {
  value: string
  onChange: (isoDate: string) => void
  placeholder?: string
  ariaLabel?: string
  clearable?: boolean
  disabled?: boolean
  className?: string
  defaultMonthYear?: number
}

function parseIsoDate(value: string): Date | undefined {
  if (!value.trim()) return undefined
  const parsed = parse(value.slice(0, 10), "yyyy-MM-dd", new Date())
  return isValid(parsed) ? parsed : undefined
}

function DateClearButton({
  visible,
  onClear,
}: Readonly<{
  visible: boolean
  onClear: () => void
}>) {
  if (!visible) return null
  return (
    <button
      type="button"
      aria-label="Clear date"
      onClick={onClear}
      className="absolute right-1.5 flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <XIcon className="size-3" />
    </button>
  )
}

function SingleCalendarPanel({
  selected,
  defaultMonth,
  clearable,
  onSelect,
}: Readonly<{
  selected: Date | undefined
  defaultMonth: Date | undefined
  clearable: boolean
  onSelect: (date: Date | undefined) => void
}>) {
  return (
    <div className="flex flex-col">
      <Calendar
        mode="single"
        selected={selected}
        defaultMonth={selected ?? defaultMonth}
        captionLayout="dropdown"
        startMonth={new Date(1950, 0)}
        endMonth={new Date(2050, 11)}
        onSelect={onSelect}
      />
      <div className="flex items-center justify-between border-t px-3 py-2">
        <Button type="button" size="xs" variant="ghost" onClick={() => onSelect(new Date())}>
          Today
        </Button>
        {clearable && selected && (
          <Button type="button" size="xs" variant="ghost" onClick={() => onSelect(undefined)}>
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}

function formatSingleLabel(selected: Date | undefined, placeholder: string): string {
  return selected ? format(selected, "MMM d, yyyy") : placeholder
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  ariaLabel,
  clearable = true,
  disabled,
  className,
  defaultMonthYear,
}: Readonly<DatePickerProps>) {
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  const selected = React.useMemo(() => parseIsoDate(value), [value])
  const fallbackMonth = React.useMemo(
    () => (defaultMonthYear ? new Date(defaultMonthYear, 0, 1) : undefined),
    [defaultMonthYear]
  )
  const label = ariaLabel ?? placeholder
  const canClear = Boolean(clearable && selected && !disabled)
  const handleSelect = (date: Date | undefined) => {
    onChange(date ? format(date, "yyyy-MM-dd") : "")
    setOpen(false)
  }

  const triggerBtn = (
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
      <span className="truncate">{formatSingleLabel(selected, placeholder)}</span>
    </Button>
  )

  const panel = (
    <SingleCalendarPanel
      selected={selected}
      defaultMonth={fallbackMonth}
      clearable={clearable}
      onSelect={handleSelect}
    />
  )

  if (isMobile) {
    return (
      <div className={cn("relative flex items-center", className)}>
        {React.cloneElement(triggerBtn, { onClick: () => setOpen(true) })}
        <DateClearButton visible={canClear} onClear={() => onChange("")} />
        <Drawer open={open} onOpenChange={setOpen} swipeDirection="down" showSwipeHandle>
          <DrawerContent>
            <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
              <DrawerTitle>{label}</DrawerTitle>
            </DrawerHeader>
            <div className="flex justify-center p-4">{panel}</div>
          </DrawerContent>
        </Drawer>
      </div>
    )
  }

  return (
    <div className={cn("relative flex items-center", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={triggerBtn} />
        <PopoverContent align="start" className="w-auto p-0">
          {panel}
        </PopoverContent>
      </Popover>
      <DateClearButton visible={canClear} onClear={() => onChange("")} />
    </div>
  )
}
