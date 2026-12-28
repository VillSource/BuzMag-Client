import { describe, expect, it } from "vitest"
import { WORKFLOWS_MODULE } from "@/adapters/shell-workflows-module"

describe("adapters/shell-workflows-module", () => {
  it("defines pinned workflows module with unique sections, mobile tab override, and menu items", () => {
    expect(WORKFLOWS_MODULE.id).toBe("workflows")
    expect(WORKFLOWS_MODULE.category).toBe("pinned")
    expect(WORKFLOWS_MODULE.showInMobileDock).toBe(true)
    expect(WORKFLOWS_MODULE.sections).toHaveLength(2)

    const adminSection = WORKFLOWS_MODULE.sections.find((s) => s.id === "admin")
    expect(adminSection?.showMobileTabsWhenSingle).toBe(true)

    const itemIds = new Set<string>()
    for (const section of WORKFLOWS_MODULE.sections) {
      expect(section.items.length).toBeGreaterThan(0)
      for (const item of section.items) {
        expect(itemIds.has(item.id)).toBe(false)
        itemIds.add(item.id)
        expect(item.label.trim().length).toBeGreaterThan(0)
      }
    }

    expect(itemIds.has("definitions")).toBe(true)
    expect(itemIds.has("running")).toBe(true)
    expect(itemIds.has("labels")).toBe(true)
  })
})
