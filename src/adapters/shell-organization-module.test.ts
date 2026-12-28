import { describe, expect, it } from "vitest"
import { ORGANIZATION_MODULE } from "@/adapters/shell-organization-module"

describe("adapters/shell-organization-module", () => {
  it("defines pinned organization module with unique sections and menu items", () => {
    expect(ORGANIZATION_MODULE.id).toBe("organization")
    expect(ORGANIZATION_MODULE.category).toBe("pinned")
    expect(ORGANIZATION_MODULE.sections).toHaveLength(3)

    const sectionIds = new Set<string>()
    const itemIds = new Set<string>()
    for (const section of ORGANIZATION_MODULE.sections) {
      expect(sectionIds.has(section.id)).toBe(false)
      sectionIds.add(section.id)
      expect(section.items.length).toBeGreaterThan(0)
      for (const item of section.items) {
        expect(itemIds.has(item.id)).toBe(false)
        itemIds.add(item.id)
        expect(item.label.trim().length).toBeGreaterThan(0)
      }
    }

    expect(itemIds.has("legal-entities")).toBe(true)
    expect(itemIds.has("units")).toBe(true)
    expect(itemIds.has("positions")).toBe(true)
  })
})
