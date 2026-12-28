import { describe, expect, it } from "vitest"
import { PROFILE_HEADER_ICON, PROFILE_NAV_GROUPS } from "@/components/profile/profile-nav"

describe("profile-nav", () => {
  it("defines two navigation groups covering all seven profile sections", () => {
    expect(PROFILE_NAV_GROUPS).toHaveLength(2)

    const allItems = PROFILE_NAV_GROUPS.flatMap((group) => group.items)
    expect(allItems).toHaveLength(7)

    const ids = allItems.map((item) => item.id)
    expect(new Set(ids).size).toBe(7)
    expect(ids).toEqual([
      "public-profile",
      "employment",
      "preferences",
      "payroll",
      "security",
      "sessions",
      "access",
    ])
  })

  it("provides non-empty labels and icon components for every nav item", () => {
    const allItems = PROFILE_NAV_GROUPS.flatMap((group) => group.items)
    for (const item of allItems) {
      expect(item.label.trim().length).toBeGreaterThan(0)
      expect(item.icon).toBeDefined()
    }
  })

  it("labels the second group as Access and exports the header icon", () => {
    expect(PROFILE_NAV_GROUPS[0].label).toBeUndefined()
    expect(PROFILE_NAV_GROUPS[1].label).toBe("Access")
    expect(PROFILE_HEADER_ICON).toBeDefined()
  })
})
