import { describe, expect, it } from "vitest"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import {
  formatLeaveAccrualLabel,
  formatLeavePortionLabel,
  formatLeaveStatusLabel,
  formatLeaveUnits,
  getAllowedLeavePortions,
  getLeaveStatusClassName,
  LEAVE_PORTION_OPTIONS,
} from "@/lib/people/leave-helpers"

describe("leave-helpers (black-box)", () => {
  it("getAllowedLeavePortions filters by flags and falls back to all options when null or none allowed", () => {
    expect(getAllowedLeavePortions(null)).toBe(LEAVE_PORTION_OPTIONS)

    const fullAndHour = {
      allowFullDay: true,
      allowHalfDay: false,
      allowHour: true,
    } as LeaveTypeDto
    expect(getAllowedLeavePortions(fullAndHour).map((o) => o.value)).toEqual(["FULL_DAY", "HOURS"])

    const none = {
      allowFullDay: false,
      allowHalfDay: false,
      allowHour: false,
    } as LeaveTypeDto
    expect(getAllowedLeavePortions(none)).toBe(LEAVE_PORTION_OPTIONS)
  })

  it("formats status, portion, and accrual labels with enum fallback", () => {
    expect(formatLeaveStatusLabel("APPROVED")).toBe("Approved")
    expect(formatLeaveStatusLabel("CUSTOM_STATE")).toBe("Custom State")
    expect(formatLeavePortionLabel("FIRST_HALF")).toBe("First Half")
    expect(formatLeavePortionLabel("OTHER_PORTION")).toBe("Other Portion")
    expect(formatLeaveAccrualLabel("MONTHLY_PRORATED")).toBe("Monthly Prorated")
    expect(formatLeaveAccrualLabel("ADHOC_GRANT")).toBe("Adhoc Grant")
  })

  it("getLeaveStatusClassName maps all known statuses cleanly", () => {
    expect(getLeaveStatusClassName("APPROVED")).toContain("emerald")
    expect(getLeaveStatusClassName("REJECTED")).toContain("rose")
    expect(getLeaveStatusClassName("CANCELLED")).toContain("line-through")
    expect(getLeaveStatusClassName("SUBMITTED")).toContain("amber")
    expect(getLeaveStatusClassName("RETURNED")).toContain("sky")
    expect(getLeaveStatusClassName("DRAFT")).toContain("bg-muted")
    expect(getLeaveStatusClassName("UNKNOWN")).toContain("bg-muted")
  })

  it("formatLeaveUnits handles integers, decimals, singular/plural hours and days, and invalid inputs", () => {
    expect(formatLeaveUnits(1, "DAY")).toBe("1 day")
    expect(formatLeaveUnits(2.5, "DAYS")).toBe("2.5 days")
    expect(formatLeaveUnits(1, "HOUR")).toBe("1 hr")
    expect(formatLeaveUnits("3.333", "Hours")).toBe("3.33 hrs")
    expect(formatLeaveUnits(null)).toBe("0")
    expect(formatLeaveUnits("abc", "day")).toBe("0 days")
  })

  describe("exception & defect audit (black-box)", () => {
    it("returns empty array when a leave type explicitly disables all portions", () => {
      const disabledAll = {
        allowFullDay: false,
        allowHalfDay: false,
        allowHour: false,
      } as LeaveTypeDto
      expect(getAllowedLeavePortions(disabledAll)).toEqual([])
    })
  })
})
