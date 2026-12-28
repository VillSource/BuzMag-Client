import { describe, expect, it } from "vitest"
import { ADMIN_CONSOLE_MODULE } from "@/adapters/shell-admin-console-module"

describe("adapters/shell-admin-console-module", () => {
  it("defines admin-console module with unique section and menu item IDs", () => {
    expect(ADMIN_CONSOLE_MODULE.id).toBe("admin-console")
    expect(ADMIN_CONSOLE_MODULE.category).toBe("more")
    expect(ADMIN_CONSOLE_MODULE.sections.length).toBeGreaterThan(0)

    const sectionIds = new Set<string>()
    const itemIds = new Set<string>()
    for (const section of ADMIN_CONSOLE_MODULE.sections) {
      expect(section.id.trim().length).toBeGreaterThan(0)
      expect(sectionIds.has(section.id)).toBe(false)
      sectionIds.add(section.id)
      expect(section.items.length).toBeGreaterThan(0)
      for (const item of section.items) {
        expect(item.id.trim().length).toBeGreaterThan(0)
        expect(itemIds.has(item.id)).toBe(false)
        itemIds.add(item.id)
        expect(item.label.trim().length).toBeGreaterThan(0)
      }
    }

    expect(itemIds.has("users")).toBe(true)
    expect(itemIds.has("roles")).toBe(true)
    expect(itemIds.has("groups")).toBe(true)
    expect(itemIds.has("sessions")).toBe(true)
  })
})
