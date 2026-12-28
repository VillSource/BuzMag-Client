import { describe, expect, it } from "vitest"
import {
  computeExpectedWorkMinutes,
  formatEnumLabel,
  formatHolidayBehaviorLabel,
  formatMinutesDuration,
  formatScheduleModeLabel,
  formatTimeShort,
  getMonthRange,
  getWeekDates,
  getWeekStartMonday,
  normalizeTimeForApi,
  resolveWorkerApiId,
  toIsoDateString,
} from "@/lib/people/time-attendance-helpers"

describe("time-attendance-helpers (black-box)", () => {
  it("resolveWorkerApiId returns option.value", () => {
    expect(
      resolveWorkerApiId({
        value: "w-1",
        label: "Alice",
        description: null,
        disable: false,
        metadata: {},
      })
    ).toBe("w-1")
  })

  it("formats enum, schedule mode, and holiday behavior labels", () => {
    expect(formatEnumLabel("HALF_DAY_LEAVE")).toBe("Half Day Leave")
    expect(formatScheduleModeLabel("FIXED_WEEKLY")).toBe("Fixed Weekly (Mon–Sun)")
    expect(formatScheduleModeLabel("CUSTOM_MODE")).toBe("Custom Mode")
    expect(formatHolidayBehaviorLabel("AUTO_OFF")).toBe("Auto Off on Public Holidays")
    expect(formatHolidayBehaviorLabel("CUSTOM_HOL")).toBe("Custom Hol")
  })

  it("formatTimeShort and normalizeTimeForApi format HH:mm and HH:mm:ss", () => {
    expect(formatTimeShort(null)).toBe("—")
    expect(formatTimeShort("08:30:00")).toBe("08:30")
    expect(normalizeTimeForApi(" 08:30 ")).toBe("08:30:00")
    expect(normalizeTimeForApi("08:30:45")).toBe("08:30:45")
  })

  it("computeExpectedWorkMinutes handles normal shifts, overnight shifts, breaks, and invalid times", () => {
    expect(computeExpectedWorkMinutes("09:00", "17:00", 60, false)).toBe(420)
    expect(computeExpectedWorkMinutes("22:00", "06:00", 30, false)).toBe(450)
    expect(computeExpectedWorkMinutes("08:00", "08:00", 0, true)).toBe(1440)
    expect(computeExpectedWorkMinutes("09:00", "10:00", 120, false)).toBe(0)
    expect(computeExpectedWorkMinutes("bad", "17:00", 0, false)).toBe(0)
  })

  it("formatMinutesDuration formats zero, negative, minutes, exact hours, and mixed durations", () => {
    expect(formatMinutesDuration(0)).toBe("0m")
    expect(formatMinutesDuration(-15)).toBe("0m")
    expect(formatMinutesDuration(null)).toBe("0m")
    expect(formatMinutesDuration(45)).toBe("45m")
    expect(formatMinutesDuration(120)).toBe("2h")
    expect(formatMinutesDuration("135")).toBe("2h 15m")
  })

  it("computes ISO date strings, month ranges, Monday week start, and 7-day week lists", () => {
    expect(toIsoDateString(new Date(2026, 0, 5))).toBe("2026-01-05")

    const june2026 = getMonthRange(2026, 5)
    expect(june2026.fromDate).toBe("2026-06-01")
    expect(june2026.toDate).toBe("2026-06-30")
    expect(june2026.days).toHaveLength(30)
    expect(june2026.leadingBlanks).toBe(0)

    // Sunday 2026-06-07 -> Monday 2026-06-01
    const mon = getWeekStartMonday(new Date(2026, 5, 7))
    expect(toIsoDateString(mon)).toBe("2026-06-01")
    expect(getWeekDates(mon)).toEqual([
      "2026-06-01",
      "2026-06-02",
      "2026-06-03",
      "2026-06-04",
      "2026-06-05",
      "2026-06-06",
      "2026-06-07",
    ])
  })

  describe("exception & defect audit (black-box)", () => {
    it("returns 0 from computeExpectedWorkMinutes for malformed minute portions", () => {
      expect(computeExpectedWorkMinutes("09:abc", "17:00", 0, false)).toBe(0)
      expect(computeExpectedWorkMinutes("09:00", "17:xyz", 0, false)).toBe(0)
    })

    it("does not turn arbitrary 5-character non-time strings into HH:mm:ss", () => {
      expect(normalizeTimeForApi("12345")).toBe("12345")
    })

    it("formats fractional minutes as whole minutes in formatMinutesDuration", () => {
      expect(formatMinutesDuration(90.5)).toBe("1h 31m")
    })
  })
})
