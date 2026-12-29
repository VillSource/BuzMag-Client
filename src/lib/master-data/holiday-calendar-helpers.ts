import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { parseIsoCalendarDate } from "@/lib/iso-calendar-date"

export const HOLIDAY_TYPE_OPTIONS = [
  { value: "PUBLIC", label: "Public Holiday" },
  { value: "SUBSTITUTE", label: "Substitute Holiday" },
  { value: "COMPANY", label: "Company Holiday" },
  { value: "OPTIONAL", label: "Optional Holiday" },
] as const

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

export const WEEKDAY_SHORT_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const

export function formatHolidayTypeLabel(type: string): string {
  const found = HOLIDAY_TYPE_OPTIONS.find((opt) => opt.value === type)
  if (found) {
    return found.label
  }
  return type
    .toLowerCase()
    .split("_")
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ""))
    .join(" ")
}

export function getHolidayTypeClassName(type: string): string {
  switch (type) {
    case "PUBLIC":
      return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
    case "SUBSTITUTE":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
    case "COMPANY":
      return "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300"
    case "OPTIONAL":
      return "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300"
    default:
      return "border-border bg-muted text-muted-foreground"
  }
}

export function getHolidayDotClassName(type: string): string {
  switch (type) {
    case "PUBLIC":
      return "bg-rose-500 text-white"
    case "SUBSTITUTE":
      return "bg-amber-500 text-white"
    case "COMPANY":
      return "bg-sky-500 text-white"
    case "OPTIONAL":
      return "bg-violet-500 text-white"
    default:
      return "bg-primary text-primary-foreground"
  }
}

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0")
  const d = String(day).padStart(2, "0")
  return `${year}-${m}-${d}`
}

export function formatHolidayDisplayDate(iso: string | null | undefined): string {
  const date = iso ? parseIsoCalendarDate(iso.slice(0, 10)) : null
  if (!date) return "—"
  return date.toLocaleDateString(undefined, {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export function buildMonthCells(year: number, monthIndex: number): Array<number | null> {
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const leadingBlanks = (firstDay + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cells: Array<number | null> = Array.from({ length: leadingBlanks }, () => null)
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(d)
  }
  return cells
}

export function indexHolidayEntriesByDate(
  entries: HolidayEntryDto[]
): Map<string, HolidayEntryDto> {
  const map = new Map<string, HolidayEntryDto>()
  for (const entry of entries) {
    map.set(entry.holidayDate.slice(0, 10), entry)
  }
  return map
}
