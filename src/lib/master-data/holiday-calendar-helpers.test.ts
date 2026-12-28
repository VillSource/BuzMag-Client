import { describe, expect, it } from "vitest"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import {
  buildMonthCells,
  formatHolidayDisplayDate,
  formatHolidayTypeLabel,
  getHolidayDotClassName,
  getHolidayTypeClassName,
  indexHolidayEntriesByDate,
  toIsoDate,
} from "@/lib/master-data/holiday-calendar-helpers"

describe("holiday-calendar-helpers (black-box)", () => {
  it("formatHolidayTypeLabel maps known options and title-cases custom snake_case types", () => {
    expect(formatHolidayTypeLabel("PUBLIC")).toBe("Public Holiday")
    expect(formatHolidayTypeLabel("OPTIONAL")).toBe("Optional Holiday")
    expect(formatHolidayTypeLabel("REGIONAL_EVENT")).toBe("Regional Event")
  })

  it("getHolidayTypeClassName and getHolidayDotClassName cover all types and fallback", () => {
    for (const type of ["PUBLIC", "SUBSTITUTE", "COMPANY", "OPTIONAL"]) {
      expect(getHolidayTypeClassName(type)).not.toContain("bg-muted")
      expect(getHolidayDotClassName(type)).not.toContain("bg-primary")
    }
    expect(getHolidayTypeClassName("OTHER")).toContain("bg-muted")
    expect(getHolidayDotClassName("OTHER")).toContain("bg-primary")
  })

  it("toIsoDate zero-pads monthIndex+1 and day", () => {
    expect(toIsoDate(2026, 0, 5)).toBe("2026-01-05")
    expect(toIsoDate(2026, 11, 31)).toBe("2026-12-31")
  })

  it("formatHolidayDisplayDate handles missing, malformed, and valid ISO dates", () => {
    expect(formatHolidayDisplayDate(null)).toBe("—")
    expect(formatHolidayDisplayDate("")).toBe("—")
    expect(formatHolidayDisplayDate("bad-date")).toBe("—")
    expect(formatHolidayDisplayDate("2026-01-01T00:00:00Z")).toContain("2026")
  })

  it("buildMonthCells starts weeks on Monday and matches exact days including leap years", () => {
    // 2026-06-01 is Monday -> 0 leading nulls, 30 days
    const june2026 = buildMonthCells(2026, 5)
    expect(june2026[0]).toBe(1)
    expect(june2026.at(-1)).toBe(30)
    expect(june2026).toHaveLength(30)

    // 2024-02-01 is Thursday -> 3 leading nulls (Mon/Tue/Wed), 29 days
    const feb2024 = buildMonthCells(2024, 1)
    expect(feb2024.slice(0, 3)).toEqual([null, null, null])
    expect(feb2024.at(-1)).toBe(29)
    expect(feb2024).toHaveLength(32)
  })

  it("indexHolidayEntriesByDate indexes by YYYY-MM-DD prefix", () => {
    const entry = { holidayDate: "2026-12-25T00:00:00Z", name: "Christmas" } as HolidayEntryDto
    const map = indexHolidayEntriesByDate([entry])
    expect(map.get("2026-12-25")).toBe(entry)
  })

  describe("exception & defect audit (black-box)", () => {
    it("rejects out-of-range calendar dates like 2026-99-99 instead of rolling into 2034", () => {
      expect(formatHolidayDisplayDate("2026-99-99")).toBe("—")
    })
  })
})
