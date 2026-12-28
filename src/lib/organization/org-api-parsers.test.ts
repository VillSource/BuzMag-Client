import { describe, expect, it } from "vitest"
import {
  buildOptionItemsMap,
  formatAddressSummary,
  formatOrgDate,
  formatOrgError,
  fromDateInputValue,
  normalizeNullableText,
  parseOrgPaged,
  safeStr,
  toDateInputValue,
  toSafeNumber,
} from "@/lib/organization/org-api-parsers"

describe("org-api-parsers (black-box)", () => {
  it("toSafeNumber parses finite numbers and numeric strings with fallback", () => {
    expect(toSafeNumber(12)).toBe(12)
    expect(toSafeNumber(" 3.5 ")).toBe(3.5)
    expect(toSafeNumber(Number.POSITIVE_INFINITY, 9)).toBe(9)
    expect(toSafeNumber("abc", 4)).toBe(4)
    expect(toSafeNumber("", 7)).toBe(7)
    expect(toSafeNumber(null, 5)).toBe(5)
  })

  it("parseOrgPaged handles undefined input, defaults, and explicit flags", () => {
    expect(parseOrgPaged(undefined, 2, 25)).toEqual({
      items: [],
      pageNumber: 2,
      pageSize: 25,
      totalCount: 0,
      totalPages: 1,
      hasNext: false,
      hasPrevious: true,
    })

    const parsed = parseOrgPaged({
      items: ["a", "b"],
      pageNumber: "1",
      pageSize: "10",
      totalCount: "50",
      totalPages: 0,
      hasNext: false,
      hasPrevious: true,
    })
    expect(parsed.totalPages).toBe(1)
    expect(parsed.hasNext).toBe(false)
    expect(parsed.hasPrevious).toBe(true)
  })

  it("safeStr and normalizeNullableText handle nullish and whitespace strings", () => {
    expect(safeStr(null, "fb")).toBe("fb")
    expect(safeStr(undefined)).toBe("")
    expect(safeStr("ok", "fb")).toBe("ok")
    expect(normalizeNullableText("   ")).toBeNull()
    expect(normalizeNullableText("  value  ")).toBe("value")
  })

  it("formatOrgError extracts nested data errors, direct fields, Error.message, or fallback", () => {
    expect(formatOrgError({ data: { errors: { name: ["Required"] } } }, "FB")).toBe("Required")
    expect(formatOrgError({ data: { detail: "Conflict" } }, "FB")).toBe("Conflict")
    expect(formatOrgError({ title: "Forbidden" }, "FB")).toBe("Forbidden")
    expect(formatOrgError({ messages: ["Array msg"] }, "FB")).toBe("Array msg")
    expect(formatOrgError(new Error("Oops"), "FB")).toBe("Oops")
    expect(formatOrgError(null, "Fallback")).toBe("Fallback")
  })

  it("formats and converts dates cleanly", () => {
    expect(formatOrgDate(null)).toBe("—")
    expect(formatOrgDate("invalid")).toBe("—")
    expect(formatOrgDate("2026-06-01T00:00:00Z")).toContain("2026")

    expect(toDateInputValue(null)).toBe("")
    expect(toDateInputValue("2026-06-15T12:30:00Z")).toBe("2026-06-15")
    expect(toDateInputValue("2026-06-15-extra-invalid")).toBe("2026-06-15")

    expect(fromDateInputValue("  ")).toBeNull()
    expect(fromDateInputValue("2026-06-15")).toBe("2026-06-15T00:00:00.000Z")
  })

  it("formatAddressSummary prefers rawAddress or joins non-blank components", () => {
    expect(formatAddressSummary(null)).toBe("—")
    expect(formatAddressSummary({ rawAddress: "  123 Main St  " })).toBe("123 Main St")
    expect(
      formatAddressSummary({
        houseNo: "99",
        road: "Sukhumvit",
        district: "  ",
        province: "Bangkok",
        postalCode: "10110",
        country: "Thailand",
      })
    ).toBe("99, Sukhumvit, Bangkok, 10110, Thailand")
    expect(formatAddressSummary({ houseNo: "   " })).toBe("—")
  })

  it("buildOptionItemsMap merges extra items with options taking precedence", () => {
    const map = buildOptionItemsMap(
      [{ value: "a", label: "Alpha", description: null, disable: false, metadata: {} }],
      { a: "Old", b: "Beta" }
    )
    expect(map).toEqual({ a: "Alpha", b: "Beta" })
  })

  describe("exception & defect audit (black-box)", () => {
    it("computes totalPages and clamps negative pageNumber/totalCount in parseOrgPaged", () => {
      const omitted = parseOrgPaged({
        items: ["a", "b"],
        pageNumber: 1,
        pageSize: 1,
        totalCount: 2,
      })
      expect(omitted.totalPages).toBe(2)
      expect(omitted.hasNext).toBe(true)

      const negative = parseOrgPaged({
        items: [],
        pageNumber: -2,
        totalCount: -5,
        totalPages: 1,
      })
      expect(negative.pageNumber).toBe(1)
      expect(negative.totalCount).toBe(0)
    })

    it("returns empty string from toDateInputValue and null from fromDateInputValue on invalid date text", () => {
      expect(toDateInputValue("not-a-date")).toBe("")
      expect(fromDateInputValue("hello")).toBeNull()
    })

    it("skips blank strings inside errors and messages arrays in formatOrgError", () => {
      expect(formatOrgError({ messages: ["   ", "Real error"] }, "Fallback")).toBe("Real error")
      expect(formatOrgError({ errors: { code: ["   "] } }, "Fallback")).toBe("Fallback")
    })
  })
})
