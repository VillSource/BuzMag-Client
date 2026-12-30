import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { format, isValid, parse } from "date-fns"
import { enUS, th } from "date-fns/locale"
import { CalendarIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"

export interface PeopleDatePickerProps {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  title?: string
  clearable?: boolean
  disabled?: boolean
  className?: string
}

function parseDateValue(value: string): Date | undefined {
  if (!value.trim()) {
    return undefined
  }
  const parsed = parse(value.slice(0, 10), "yyyy-MM-dd", new Date())
  return isValid(parsed) ? parsed : undefined
}

function DatePickerTriggerButton({
  id,
  selected,
  placeholder,
  ariaLabel,
  title,
  clearable,
  disabled,
  className,
  onClear,
  onClick,
}: Readonly<{
  id?: string
  selected: Date | undefined
  placeholder: string
  ariaLabel?: string
  title?: string
  clearable: boolean
  disabled?: boolean
  className?: string
  onClear: () => void
  onClick?: () => void
}>) {
  const { t: tPeople, i18n } = useTranslation()
  const datePattern = i18n.resolvedLanguage === "th" ? "d MMM yyyy" : "MMM d, yyyy"

  return (
    <div className={cn("relative flex items-center", className)}>
      <Button
        id={id}
        type="button"
        variant="outline"
        disabled={disabled}
        aria-label={ariaLabel}
        title={title}
        onClick={onClick}
        className={cn(
          "h-8 w-full justify-start px-2.5 text-left font-normal",
          !selected && "text-muted-foreground",
          clearable && selected && "pr-7"
        )}
      >
        <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">
          {selected
            ? format(selected, datePattern, { locale: i18n.resolvedLanguage === "th" ? th : enUS })
            : placeholder}
        </span>
      </Button>
      {clearable && selected && !disabled && (
        <button
          type="button"
          aria-label={tPeople("people.text_a0aea5917b")}
          onClick={(e) => {
            e.stopPropagation()
            onClear()
          }}
          className="absolute right-1.5 flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <XIcon className="size-3" />
        </button>
      )}
    </div>
  )
}

export function PeopleDatePicker({
  id,
  value,
  onChange,
  placeholder,
  ariaLabel,
  title,
  clearable = true,
  disabled,
  className,
}: Readonly<PeopleDatePickerProps>) {
  const { t, i18n } = useTranslation()
  const placeholderText = placeholder ?? t("people.pickDate")
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  const selected = React.useMemo(() => parseDateValue(value), [value])

  const handleSelect = (date: Date | undefined) => {
    onChange(date ? format(date, "yyyy-MM-dd") : "")
    setOpen(false)
  }

  const calendarNode = (
    <Calendar
      mode="single"
      locale={i18n.resolvedLanguage === "th" ? th : enUS}
      selected={selected}
      defaultMonth={selected}
      captionLayout="dropdown"
      startMonth={new Date(1940, 0)}
      endMonth={new Date(2050, 11)}
      onSelect={handleSelect}
    />
  )

  if (isMobile) {
    return (
      <>
        <DatePickerTriggerButton
          id={id}
          selected={selected}
          placeholder={placeholderText}
          ariaLabel={ariaLabel}
          title={title}
          clearable={clearable}
          disabled={disabled}
          className={className}
          onClear={() => onChange("")}
          onClick={() => setOpen(true)}
        />
        <Drawer open={open} onOpenChange={setOpen} swipeDirection="down" showSwipeHandle>
          <DrawerContent>
            <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
              <DrawerTitle>{ariaLabel ?? placeholderText}</DrawerTitle>
            </DrawerHeader>
            <div className="flex justify-center p-4">{calendarNode}</div>
          </DrawerContent>
        </Drawer>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <DatePickerTriggerButton
            id={id}
            selected={selected}
            placeholder={placeholderText}
            ariaLabel={ariaLabel}
            title={title}
            clearable={clearable}
            disabled={disabled}
            className={className}
            onClear={() => onChange("")}
          />
        }
      />
      <PopoverContent align="start" className="w-auto p-0">
        {calendarNode}
      </PopoverContent>
    </Popover>
  )
}
