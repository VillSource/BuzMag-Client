import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import i18n from "@/lib/i18n"

export const SCHEDULE_MODE_OPTIONS = [
  {
    value: "FIXED_WEEKLY",
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.enums.scheduleMode.FIXED_WEEKLY")
    },
  },
  {
    value: "ROTATING_CYCLE",
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.enums.scheduleMode.ROTATING_CYCLE")
    },
  },
  {
    value: "ROSTER_ONLY",
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.enums.scheduleMode.ROSTER_ONLY")
    },
  },
] as const

export const HOLIDAY_BEHAVIOR_OPTIONS = [
  {
    value: "AUTO_OFF",
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.enums.holidayBehavior.AUTO_OFF")
    },
  },
  {
    value: "WORK_AS_SCHEDULED",
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.enums.holidayBehavior.WORK_AS_SCHEDULED")
    },
  },
  {
    value: "HALF_DAY",
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.enums.holidayBehavior.HALF_DAY")
    },
  },
] as const

export const ROSTER_ENTRY_TYPE_OPTIONS = [
  {
    value: "WORKING_SHIFT",
    get label() {
      return i18n.t("peopleUi.roster.enums.rosterEntryType.WORKING_SHIFT")
    },
  },
  {
    value: "WEEKLY_OFF",
    get label() {
      return i18n.t("peopleUi.roster.enums.rosterEntryType.WEEKLY_OFF")
    },
  },
  {
    value: "HOLIDAY_OFF",
    get label() {
      return i18n.t("peopleUi.roster.enums.rosterEntryType.HOLIDAY_OFF")
    },
  },
] as const

export const SHIFT_COLOR_PRESETS = [
  "#2563eb",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
] as const

/** Backend FIXED_WEEKLY uses .NET DayOfWeek: 0 = Sunday .. 6 = Saturday. */
export const FIXED_WEEKLY_DAYS = [
  {
    dayIndex: 1,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.mon")
    },
  },
  {
    dayIndex: 2,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.tue")
    },
  },
  {
    dayIndex: 3,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.wed")
    },
  },
  {
    dayIndex: 4,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.thu")
    },
  },
  {
    dayIndex: 5,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.fri")
    },
  },
  {
    dayIndex: 6,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.sat")
    },
  },
  {
    dayIndex: 0,
    get label() {
      return i18n.t("peopleUi.shiftsSchedules.weekdays.long.sun")
    },
  },
] as const

export const WEEKDAY_SHORT_KEYS = [
  "peopleUi.shiftsSchedules.weekdays.short.mon",
  "peopleUi.shiftsSchedules.weekdays.short.tue",
  "peopleUi.shiftsSchedules.weekdays.short.wed",
  "peopleUi.shiftsSchedules.weekdays.short.thu",
  "peopleUi.shiftsSchedules.weekdays.short.fri",
  "peopleUi.shiftsSchedules.weekdays.short.sat",
  "peopleUi.shiftsSchedules.weekdays.short.sun",
] as const

export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

export function resolveWorkerApiId(option: UnifiedOptionItemDto): string {
  return option.value
}

export function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ""))
    .join(" ")
}

export function formatScheduleModeLabel(mode: string): string {
  const key = `peopleUi.shiftsSchedules.enums.scheduleMode.${mode}`
  if (i18n.exists(key)) return i18n.t(key)
  return formatEnumLabel(mode)
}

export function formatHolidayBehaviorLabel(behavior: string): string {
  const key = `peopleUi.shiftsSchedules.enums.holidayBehavior.${behavior}`
  if (i18n.exists(key)) return i18n.t(key)
  return formatEnumLabel(behavior)
}

export function formatTimeShort(time: string | null | undefined): string {
  if (!time) {
    return "—"
  }
  return time.slice(0, 5)
}

export function normalizeTimeForApi(time: string): string {
  const trimmed = time.trim()
  if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(trimmed)) {
    return `${trimmed}:00`
  }
  return trimmed
}

function parseTimeMinutes(time: string): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(time.trim())
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

export function computeExpectedWorkMinutes(
  startTime: string,
  endTime: string,
  breakMinutes: number,
  crossesMidnight: boolean
): number {
  const startTotal = parseTimeMinutes(startTime)
  let endTotal = parseTimeMinutes(endTime)
  if (startTotal === null || endTotal === null) {
    return 0
  }
  if (crossesMidnight || endTotal < startTotal) {
    endTotal += 24 * 60
  }
  return Math.max(0, endTotal - startTotal - Math.max(0, breakMinutes || 0))
}

export function formatMinutesDuration(minutes: number | string | null | undefined): string {
  const num = Math.round(Number(minutes ?? 0))
  if (!Number.isFinite(num) || num <= 0) {
    return i18n.t("peopleUi.shiftsSchedules.duration.minutesShort", { minutes: 0 })
  }
  const h = Math.floor(num / 60)
  const m = num % 60
  if (h === 0) {
    return i18n.t("peopleUi.shiftsSchedules.duration.minutesShort", { minutes: m })
  }
  if (m === 0) {
    return i18n.t("peopleUi.shiftsSchedules.duration.hoursShort", { hours: h })
  }
  return i18n.t("peopleUi.shiftsSchedules.duration.hoursMinutesShort", { hours: h, minutes: m })
}

export function toIsoDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function getMonthRange(
  year: number,
  monthIndex: number
): {
  fromDate: string
  toDate: string
  days: string[]
  leadingBlanks: number
} {
  const first = new Date(year, monthIndex, 1)
  const leadingBlanks = (first.getDay() + 6) % 7
  const totalDays = new Date(year, monthIndex + 1, 0).getDate()
  const days: string[] = []
  for (let d = 1; d <= totalDays; d += 1) {
    days.push(toIsoDateString(new Date(year, monthIndex, d)))
  }
  return {
    fromDate: days[0],
    toDate: days.at(-1) ?? "",
    days,
    leadingBlanks,
  }
}

export function getWeekStartMonday(baseDate: Date): Date {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate())
  const diff = (copy.getDay() + 6) % 7
  copy.setDate(copy.getDate() - diff)
  return copy
}

export function getWeekDates(weekStart: Date): string[] {
  const result: string[] = []
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i)
    result.push(toIsoDateString(d))
  }
  return result
}
