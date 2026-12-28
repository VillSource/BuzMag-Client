import { describe, expect, it } from "vitest"
import { MORE_MOCK_MODULES } from "@/adapters/shell-mock-more-modules"

describe("adapters/shell-mock-more-modules", () => {
  it("contains unique module IDs all categorized as more with valid sections and unique menu IDs", () => {
    expect(MORE_MOCK_MODULES.length).toBeGreaterThan(0)
    const moduleIds = new Set<string>()

    for (const mod of MORE_MOCK_MODULES) {
      expect(mod.id.trim().length).toBeGreaterThan(0)
      expect(moduleIds.has(mod.id)).toBe(false)
      moduleIds.add(mod.id)
      expect(mod.category).toBe("more")
      expect(mod.name.trim().length).toBeGreaterThan(0)
      expect(mod.sections.length).toBeGreaterThan(0)
      if (mod.routePath !== undefined) {
        expect(mod.routePath.startsWith("/")).toBe(true)
      }

      const sectionIds = new Set<string>()
      const menuIds = new Set<string>()
      for (const section of mod.sections) {
        expect(sectionIds.has(section.id)).toBe(false)
        sectionIds.add(section.id)
        expect(section.items.length).toBeGreaterThan(0)
        for (const item of section.items) {
          expect(menuIds.has(item.id)).toBe(false)
          menuIds.add(item.id)
          expect(item.label.trim().length).toBeGreaterThan(0)
        }
      }
    }
  })
})
