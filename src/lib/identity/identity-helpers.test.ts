import { describe, expect, it } from "vitest"
import { formatIdentityError, groupPermissionsByResource } from "@/lib/identity/identity-helpers"

describe("identity-helpers (black-box)", () => {
  describe("formatIdentityError", () => {
    it("prefers nested error.data payload messages", () => {
      expect(
        formatIdentityError({ data: { detail: "Duplicate email" }, message: "400" }, "FB")
      ).toBe("Duplicate email")
      expect(formatIdentityError({ data: { title: "Bad Request" } }, "FB")).toBe("Bad Request")
      expect(formatIdentityError({ data: { messages: ["First msg", "Second"] } }, "FB")).toBe(
        "First msg"
      )
      expect(
        formatIdentityError({ data: { errors: { email: ["Invalid email format"] } } }, "FB")
      ).toBe("Invalid email format")
    })

    it("falls back to direct record fields, Error.message, or fallback string", () => {
      expect(formatIdentityError({ message: "Direct error" }, "FB")).toBe("Direct error")
      expect(formatIdentityError(new Error("Boom"), "FB")).toBe("Boom")
      expect(formatIdentityError({ detail: "   " }, "FB")).toBe("FB")
      expect(formatIdentityError(null, "Fallback")).toBe("Fallback")
      expect(formatIdentityError("oops", "Fallback")).toBe("Fallback")
    })
  })

  describe("groupPermissionsByResource", () => {
    const entries = [
      { name: "Users.Read", resource: "Users", action: "Read", description: "View users" },
      { name: "Users.Write", resource: "Users", action: "Write", description: "Edit users" },
      { name: "Audit.View", resource: "Audit", action: "View", description: "Read audit logs" },
      { name: "Misc.Run", resource: "", action: "Run", description: "Run task" },
    ]

    it("groups entries alphabetically and defaults blank resource to General", () => {
      const grouped = groupPermissionsByResource(entries, "")
      expect(grouped.map((g) => g.resource)).toEqual(["Audit", "General", "Users"])
      expect(grouped.find((g) => g.resource === "Users")?.entries).toHaveLength(2)
    })

    it("filters case-insensitively across name, resource, action, and description", () => {
      const byDesc = groupPermissionsByResource(entries, "  AUDIT LOGS ")
      expect(byDesc).toHaveLength(1)
      expect(byDesc[0]?.resource).toBe("Audit")

      expect(groupPermissionsByResource(entries, "nonexistent")).toEqual([])
    })
  })

  describe("defect audit (black-box)", () => {
    it("does not match missing optional permission fields when searching for 'undefined'", () => {
      const sparse = [
        {
          name: "Reports.View",
          resource: "Reports",
          action: "View",
          description: undefined,
        },
      ]
      expect(groupPermissionsByResource(sparse, "undefined")).toEqual([])
    })

    it("skips blank strings inside messages array when formatting errors", () => {
      expect(formatIdentityError({ messages: ["   ", "Real validation error"] }, "Fallback")).toBe(
        "Real validation error"
      )
    })
  })
})
