import { describe, expect, it } from "vitest"
import { PEOPLE_MODULE } from "@/adapters/shell-people-module"

describe("adapters/shell-people-module", () => {
  it("defines workspace people module with unique sections and menu items", () => {
    expect(PEOPLE_MODULE.id).toBe("people")
    expect(PEOPLE_MODULE.category).toBe("workspace")
    expect(PEOPLE_MODULE.showInMobileDock).toBe(true)
    expect(PEOPLE_MODULE.sections).toHaveLength(3)

    const sectionIds = new Set<string>()
    const itemIds = new Set<string>()
    for (const section of PEOPLE_MODULE.sections) {
      expect(sectionIds.has(section.id)).toBe(false)
      sectionIds.add(section.id)
      expect(section.items.length).toBeGreaterThan(0)
      for (const item of section.items) {
        expect(itemIds.has(item.id)).toBe(false)
        itemIds.add(item.id)
        expect(item.label.trim().length).toBeGreaterThan(0)
      }
    }

    expect(itemIds.has("persons")).toBe(true)
    expect(itemIds.has("workers")).toBe(true)
    expect(itemIds.has("leave-requests")).toBe(true)
  })
})
