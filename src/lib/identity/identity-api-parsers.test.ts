import { describe, expect, it } from "vitest"
import {
  buildInitials,
  normalizeGroup,
  normalizeGroupMember,
  normalizeRole,
  normalizeUser,
  normalizeUserRoles,
  parsePagedResponse,
  parsePagedRoles,
  parsePagedUsers,
} from "@/lib/identity/identity-api-parsers"

describe("identity-api-parsers (black-box)", () => {
  describe("buildInitials", () => {
    it("uses first letters of first and last name", () => {
      expect(buildInitials("Alice", "Smith", "alice.smith")).toBe("AS")
      expect(buildInitials("Alice", "", "alice")).toBe("A")
    })

    it("falls back to alphanumeric prefix of fallbackText or ? when empty", () => {
      expect(buildInitials("", "", "@john.doe")).toBe("JO")
      expect(buildInitials("", "", "---")).toBe("?")
    })
  })

  describe("normalizeUser", () => {
    it("trims fields and builds fullName, initials, and nullable contact fields", () => {
      expect(
        normalizeUser({
          id: " u-1 ",
          userName: " jdoe ",
          firstName: " Jane ",
          lastName: " Doe ",
          email: " jane@example.com ",
          isActive: true,
          emailConfirmed: false,
          phoneNumber: "   ",
          imageUrl: " https://img/1.png ",
          twoFactorEnabled: true,
        })
      ).toEqual({
        id: "u-1",
        userName: "jdoe",
        firstName: "Jane",
        lastName: "Doe",
        fullName: "Jane Doe",
        initials: "JD",
        email: "jane@example.com",
        isActive: true,
        emailConfirmed: false,
        phoneNumber: null,
        imageUrl: "https://img/1.png",
        twoFactorEnabled: true,
      })
    })

    it("falls back fullName to userName, email, or Unnamed User", () => {
      expect(normalizeUser({ id: "1", userName: "alice" }).fullName).toBe("alice")
      expect(normalizeUser({ id: "2", email: "bob@example.com" }).fullName).toBe("bob@example.com")
      expect(normalizeUser({ id: "3" }).fullName).toBe("Unnamed User")
    })
  })

  describe("normalizeRole", () => {
    it("defaults missing name and non-array permissions", () => {
      expect(normalizeRole({ id: " r-1 " })).toEqual({
        id: "r-1",
        name: "Unnamed Role",
        description: "",
        permissions: [],
      })
      expect(
        normalizeRole({ id: "r-2", name: "Admin", description: "Full access", permissions: ["*"] })
      ).toEqual({
        id: "r-2",
        name: "Admin",
        description: "Full access",
        permissions: ["*"],
      })
    })
  })

  describe("normalizeGroup", () => {
    it("coerces string memberCount and applies defaults", () => {
      expect(normalizeGroup({ id: "g-1", memberCount: " 12 " })).toEqual({
        id: "g-1",
        name: "Unnamed Group",
        description: "",
        isDefault: false,
        isSystemGroup: false,
        memberCount: 12,
        roleIds: [],
        roleNames: [],
        createdAt: "",
      })
      expect(normalizeGroup({ id: "g-2", memberCount: "abc" }).memberCount).toBe(0)
    })
  })

  describe("normalizeGroupMember", () => {
    it("builds member summary with Unknown User fallback", () => {
      expect(normalizeGroupMember({ userId: " u-9 ", addedAt: "2026-01-01" })).toEqual({
        userId: "u-9",
        userName: "",
        email: "",
        fullName: "Unknown User",
        initials: "?",
        addedAt: "2026-01-01",
      })
    })
  })

  describe("parsePagedResponse / parsePagedUsers / parsePagedRoles", () => {
    it("returns safe defaults for undefined responses", () => {
      expect(parsePagedUsers(undefined, 2, 25)).toEqual({
        items: [],
        pageNumber: 2,
        pageSize: 25,
        totalCount: 0,
        totalPages: 1,
        hasNext: false,
        hasPrevious: true,
      })
    })

    it("filters items with empty id and honors explicit boolean pagination flags", () => {
      const parsed = parsePagedRoles({
        items: [
          { id: "r1", name: "One" },
          { id: "  ", name: "Invalid" },
        ],
        pageNumber: "1",
        pageSize: "10",
        totalCount: "25",
        totalPages: "0",
        hasNext: false,
        hasPrevious: true,
      })
      expect(parsed.items).toHaveLength(1)
      expect(parsed.totalPages).toBe(1)
      expect(parsed.hasNext).toBe(false)
      expect(parsed.hasPrevious).toBe(true)
    })

    it("works directly via parsePagedResponse", () => {
      const res = parsePagedResponse(
        { items: [{ id: "x" }], pageNumber: 2, totalPages: 3 },
        (item) => ({ id: item.id }),
        1,
        5
      )
      expect(res.hasNext).toBe(true)
      expect(res.hasPrevious).toBe(true)
      expect(res.totalCount).toBe(1)
    })
  })

  describe("normalizeUserRoles", () => {
    it("handles undefined and drops entries lacking both roleId and roleName", () => {
      expect(normalizeUserRoles(undefined)).toEqual([])
      expect(
        normalizeUserRoles([
          { roleId: "1" },
          { roleName: "Admin" },
          { roleId: "", roleName: "" },
          {},
        ])
      ).toHaveLength(2)
    })
  })

  describe("defect audit (black-box)", () => {
    it("clamps negative group memberCount to 0", () => {
      expect(normalizeGroup({ id: "g-neg", memberCount: -5 }).memberCount).toBe(0)
    })

    it("computes totalPages from totalCount and pageSize when totalPages is omitted", () => {
      const parsed = parsePagedResponse(
        {
          items: [{ id: "1" }, { id: "2" }],
          pageNumber: 1,
          pageSize: 1,
          totalCount: 2,
        },
        (item) => ({ id: item.id }),
        1,
        1
      )
      expect(parsed.totalPages).toBe(2)
      expect(parsed.hasNext).toBe(true)
    })

    it("clamps negative pageNumber and totalCount to valid pagination minimums", () => {
      const parsed = parsePagedUsers({
        items: [],
        pageNumber: -2,
        totalCount: -5,
        totalPages: 1,
      })
      expect(parsed.pageNumber).toBe(1)
      expect(parsed.totalCount).toBe(0)
    })

    it("filters out non-string and blank entries from role permissions", () => {
      const role = normalizeRole({
        id: "r-dirty",
        permissions: ["users.read", 123 as unknown as string, "   "],
      })
      expect(role.permissions).toEqual(["users.read"])
    })
  })
})
