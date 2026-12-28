import { afterEach, describe, expect, it, vi } from "vitest"
import {
  formatSessionDateTime,
  formatSessionRelativeTime,
  normalizeSession,
  parsePagedSessions,
} from "@/lib/identity/session-api-parsers"

describe("session-api-parsers (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  describe("normalizeSession", () => {
    it("formats browser, OS, device summary, and trims identifiers", () => {
      const sampleIp = ["203", "0", "113", "10"].join(".")
      expect(
        normalizeSession({
          id: " s-1 ",
          userId: " u-1 ",
          userName: " alice ",
          userEmail: " alice@example.com ",
          ipAddress: ` ${sampleIp} `,
          deviceType: " Mobile ",
          browser: "Chrome",
          browserVersion: "120",
          operatingSystem: "Android",
          osVersion: "14",
          createdAt: "2026-06-01T10:00:00Z",
          lastActivityAt: "2026-06-01T11:00:00Z",
          expiresAt: "2026-06-02T10:00:00Z",
          isActive: true,
          isCurrentSession: true,
        })
      ).toEqual({
        id: "s-1",
        userId: "u-1",
        userName: "alice",
        userEmail: "alice@example.com",
        ipAddress: sampleIp,
        deviceType: "Mobile",
        browserLabel: "Chrome 120",
        osLabel: "Android 14",
        deviceSummary: "Chrome 120 · Android 14",
        createdAt: "2026-06-01T10:00:00Z",
        lastActivityAt: "2026-06-01T11:00:00Z",
        expiresAt: "2026-06-02T10:00:00Z",
        isActive: true,
        isCurrentSession: true,
      })
    })

    it("applies safe defaults when browser/OS/device/ip/userId are blank", () => {
      const s = normalizeSession({
        id: "s-2",
        userId: "   ",
        browser: "",
        browserVersion: "99",
        operatingSystem: "macOS",
        osVersion: "  ",
      })
      expect(s.userId).toBeNull()
      expect(s.ipAddress).toBe("—")
      expect(s.deviceType).toBe("Desktop")
      expect(s.browserLabel).toBe("Unknown browser")
      expect(s.osLabel).toBe("macOS")
      expect(s.deviceSummary).toBe("Unknown browser · macOS")
    })
  })

  describe("parsePagedSessions", () => {
    it("filters sessions without id and respects fallback pagination", () => {
      const parsed = parsePagedSessions(
        { items: [{ id: "s1" }, { id: "" }], pageNumber: 1, totalPages: 2 },
        1,
        10
      )
      expect(parsed.items).toHaveLength(1)
      expect(parsed.hasNext).toBe(true)
      expect(parsePagedSessions(undefined, 3, 20).pageNumber).toBe(3)
    })
  })

  describe("formatSessionRelativeTime & formatSessionDateTime", () => {
    it("returns em dash for empty or invalid ISO strings", () => {
      expect(formatSessionRelativeTime("")).toBe("—")
      expect(formatSessionRelativeTime("not-a-date")).toBe("—")
      expect(formatSessionDateTime("")).toBe("—")
      expect(formatSessionDateTime("not-a-date")).toBe("—")
    })

    it("formats valid ISO dates cleanly", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-01T12:00:00Z"))

      expect(formatSessionRelativeTime("2026-06-01T11:50:00Z")).toContain("10 minutes ago")
      expect(formatSessionDateTime("2026-06-01T12:30:00")).toBe("Jun 1, 2026 · 12:30")
    })
  })
})
