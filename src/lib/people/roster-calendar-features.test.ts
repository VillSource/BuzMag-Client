import { describe, expect, it } from "vitest"
import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import { buildRosterCalendarFeatures, checkIsDayOff } from "@/lib/people/roster-calendar-features"

const shiftMorn = {
  refId: "sh-1",
  code: "MORN",
  name: "Morning Shift",
  startTime: "08:00:00",
  endTime: "17:00:00",
  colorHex: "#10b981",
} as ShiftDefinitionDto

describe("roster-calendar-features (black-box)", () => {
  it("checkIsDayOff detects weekly off and holiday off from roster or resolved schedule", () => {
    expect(checkIsDayOff({ entryType: "WEEKLY_OFF" } as ShiftRosterEntryDto)).toBe(true)
    expect(checkIsDayOff({ entryType: "HOLIDAY_OFF" } as ShiftRosterEntryDto)).toBe(true)
    expect(
      checkIsDayOff(undefined, { dayType: "PUBLIC_HOLIDAY_OFF" } as EffectiveDayScheduleDto)
    ).toBe(true)
    expect(checkIsDayOff(undefined, { dayType: "WEEKLY_OFF" } as EffectiveDayScheduleDto)).toBe(
      true
    )
    expect(
      checkIsDayOff(
        { entryType: "WORKING_SHIFT" } as ShiftRosterEntryDto,
        { dayType: "WORKING_DAY" } as EffectiveDayScheduleDto
      )
    ).toBe(false)
  })

  it("buildRosterCalendarFeatures emits holiday, shift, resolved time, off day, and roster-only features", () => {
    const shiftsById = new Map<string, ShiftDefinitionDto>([["sh-1", shiftMorn]])
    const rosterByDate = new Map<string, ShiftRosterEntryDto>([
      [
        "2026-06-05",
        {
          refId: "ro-5",
          entryType: "WORKING_SHIFT",
          status: "Published",
          shiftDefinitionRefId: "sh-1",
        } as ShiftRosterEntryDto,
      ],
    ])
    const resolvedDays: EffectiveDayScheduleDto[] = [
      {
        date: "2026-06-01T00:00:00Z",
        isPublicHoliday: true,
        holidayName: "Founders Day",
        shiftDefinitionRefId: "sh-1",
        dayType: "WORKING_DAY",
      } as EffectiveDayScheduleDto,
      {
        date: "2026-06-02",
        isPublicHoliday: false,
        startTime: "09:00:00",
        endTime: "18:00:00",
        dayType: "WORKING_DAY",
      } as EffectiveDayScheduleDto,
      {
        date: "2026-06-03",
        isPublicHoliday: false,
        dayType: "WEEKLY_OFF",
      } as EffectiveDayScheduleDto,
    ]

    const features = buildRosterCalendarFeatures({ resolvedDays, rosterByDate, shiftsById })
    expect(features.map((f) => [f.id, f.name])).toEqual([
      ["hol-2026-06-01", "Founders Day"],
      ["shift-2026-06-01", "MORN 08:00–17:00"],
      ["res-2026-06-02", "09:00–18:00"],
      ["off-2026-06-03", "Day off"],
      ["roster-2026-06-05", "MORN 08:00–17:00"],
    ])
  })
})
