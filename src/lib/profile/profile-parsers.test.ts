import { describe, expect, it } from "vitest"
import {
  formatProfileDate,
  formatProfileDateTime,
  formatProfileError,
  normalizeProfileIdentity,
} from "@/lib/profile/profile-parsers"

describe("profile-parsers (black-box)", () => {
  describe("normalizeProfileIdentity", () => {
    it("merges API user over fallback profile with API precedence", () => {
      const identity = normalizeProfileIdentity(
        {
          id: "api-1",
          userName: "jdoe",
          firstName: "Jane",
          lastName: "Doe",
          email: "jane@corp.example",
          phoneNumber: "+1-555-0100",
          imageUrl: "https://cdn/api.png",
          isActive: false,
          emailConfirmed: true,
          twoFactorEnabled: true,
        },
        {
          id: "fb-1",
          name: "Old Name",
          email: "old@corp.example",
          initials: "ON",
          role: "Admin",
          avatarUrl: "https://cdn/fb.png",
        }
      )
      expect(identity).toEqual({
        id: "api-1",
        userName: "jdoe",
        firstName: "Jane",
        lastName: "Doe",
        fullName: "Jane Doe",
        initials: "ON",
        email: "jane@corp.example",
        phoneNumber: "+1-555-0100",
        imageUrl: "https://cdn/api.png",
        isActive: false,
        emailConfirmed: true,
        twoFactorEnabled: true,
        roleLabel: "Admin",
      })
    })

    it("splits fallback full name and derives defaults when API user is absent", () => {
      const identity = normalizeProfileIdentity(undefined, {
        id: "fb-2",
        name: "Ada Byron Lovelace",
        email: "ada@example.com",
        initials: "",
        role: "",
      })
      expect(identity).toEqual({
        id: "fb-2",
        userName: "ada",
        firstName: "Ada",
        lastName: "Byron Lovelace",
        fullName: "Ada Byron Lovelace",
        initials: "AL",
        email: "ada@example.com",
        phoneNumber: "",
        imageUrl: null,
        isActive: true,
        emailConfirmed: false,
        twoFactorEnabled: false,
        roleLabel: "Workspace Member",
      })
    })

    it("returns safe Workspace User defaults when both inputs are empty", () => {
      const identity = normalizeProfileIdentity(undefined, null)
      expect(identity.fullName).toBe("Workspace User")
      expect(identity.userName).toBe("user")
      expect(identity.initials).toBe("WU")
      expect(identity.roleLabel).toBe("Workspace Member")
      expect(identity.isActive).toBe(true)
    })
  })

  describe("formatProfileDateTime & formatProfileDate", () => {
    it("returns em dash for missing or unparseable date values", () => {
      expect(formatProfileDateTime()).toBe("—")
      expect(formatProfileDateTime(null)).toBe("—")
      expect(formatProfileDateTime("not-a-date")).toBe("—")

      expect(formatProfileDate()).toBe("—")
      expect(formatProfileDate("")).toBe("—")
      expect(formatProfileDate("not-a-date")).toBe("—")
    })

    it("formats valid ISO dates", () => {
      expect(formatProfileDateTime("2026-06-01T10:30:00Z")).not.toBe("2026-06-01T10:30:00Z")
      expect(formatProfileDate("2026-06-01T10:30:00Z")).not.toBe("2026-06-01T10:30:00Z")
    })
  })

  describe("formatProfileError", () => {
    it("prefers detail > message > title > fallback", () => {
      expect(
        formatProfileError({ detail: "Detail", message: "Message", title: "Title" }, "FB")
      ).toBe("Detail")
      expect(formatProfileError({ message: "Message", title: "Title" }, "FB")).toBe("Message")
      expect(formatProfileError({ title: "Title" }, "FB")).toBe("Title")
      expect(formatProfileError({ detail: "   " }, "FB")).toBe("FB")
      expect(formatProfileError(null, "FB")).toBe("FB")
      expect(formatProfileError("err", "FB")).toBe("FB")
    })
  })

  describe("defect audit (black-box)", () => {
    it("does not throw TypeError when error.detail is a non-string value", () => {
      expect(() => formatProfileError({ detail: 404 }, "Fallback")).not.toThrow()
      expect(formatProfileError({ detail: 404 }, "Fallback")).toBe("Fallback")
    })

    it("falls back from whitespace-only apiUser.imageUrl to fallback.avatarUrl", () => {
      const identity = normalizeProfileIdentity(
        { id: "api-ws", imageUrl: "   " },
        {
          id: "fb-ws",
          name: "User",
          email: "u@example.com",
          initials: "US",
          role: "Member",
          avatarUrl: "https://cdn.example/avatar.png",
        }
      )
      expect(identity.imageUrl).toBe("https://cdn.example/avatar.png")
    })
  })
})
