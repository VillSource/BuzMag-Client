import { describe, expect, it } from "vitest"
import {
  formatApprovalTimestamp,
  isSafeInternalSourceUrl,
  parseOpenReviewCount,
} from "@/lib/approvals/approval-snapshot-parsers"

describe("approval-snapshot-parsers (black-box)", () => {
  describe("formatApprovalTimestamp", () => {
    it("returns em dash for nullish, empty, or invalid dates", () => {
      expect(formatApprovalTimestamp(null)).toBe("—")
      expect(formatApprovalTimestamp(undefined)).toBe("—")
      expect(formatApprovalTimestamp("")).toBe("—")
      expect(formatApprovalTimestamp("not-a-date")).toBe("—")
    })

    it("formats valid ISO timestamps into a non-empty locale string", () => {
      const formatted = formatApprovalTimestamp("2026-05-15T14:30:00Z")
      expect(formatted).not.toBe("—")
      expect(formatted.length).toBeGreaterThan(4)
    })
  })

  describe("parseOpenReviewCount", () => {
    it("returns positive finite numbers and 0 otherwise", () => {
      expect(parseOpenReviewCount(5)).toBe(5)
      expect(parseOpenReviewCount("12")).toBe(12)
      expect(parseOpenReviewCount(0)).toBe(0)
      expect(parseOpenReviewCount(-4)).toBe(0)
      expect(parseOpenReviewCount("abc")).toBe(0)
      expect(parseOpenReviewCount(Number.POSITIVE_INFINITY)).toBe(0)
      expect(parseOpenReviewCount(Number.NaN)).toBe(0)
    })
  })

  describe("isSafeInternalSourceUrl", () => {
    it("accepts single-slash internal paths and rejects protocol-relative or external URLs", () => {
      expect(isSafeInternalSourceUrl("/approvals/123")).toBe(true)
      expect(isSafeInternalSourceUrl("/")).toBe(true)
      expect(isSafeInternalSourceUrl("//evil.com/path")).toBe(false)
      expect(isSafeInternalSourceUrl("https://evil.com")).toBe(false)
      expect(isSafeInternalSourceUrl("javascript:alert(1)")).toBe(false)
      expect(isSafeInternalSourceUrl("approvals/123")).toBe(false)
      expect(isSafeInternalSourceUrl("")).toBe(false)
      expect(isSafeInternalSourceUrl(null)).toBe(false)
      expect(isSafeInternalSourceUrl(undefined)).toBe(false)
    })
  })

  describe("defect audit (black-box)", () => {
    it("rejects backslash-prefixed open-redirect source URLs", () => {
      expect(isSafeInternalSourceUrl("/\\evil.com")).toBe(false)
    })

    it("truncates fractional open review counts to an integer", () => {
      expect(parseOpenReviewCount(2.9)).toBe(2)
    })
  })
})
