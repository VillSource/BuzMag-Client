import { describe, expect, it } from "vitest"
import { APPROVALS_MODULE } from "@/adapters/shell-approvals-module"

describe("adapters/shell-approvals-module", () => {
  it("defines pinned approvals module for mobile dock with unique section and menu IDs", () => {
    expect(APPROVALS_MODULE.id).toBe("approvals")
    expect(APPROVALS_MODULE.category).toBe("pinned")
    expect(APPROVALS_MODULE.showInMobileDock).toBe(true)
    expect(typeof APPROVALS_MODULE.mobileDockOrder).toBe("number")

    const itemIds = new Set<string>()
    for (const section of APPROVALS_MODULE.sections) {
      expect(section.items.length).toBeGreaterThan(0)
      for (const item of section.items) {
        expect(itemIds.has(item.id)).toBe(false)
        itemIds.add(item.id)
        expect(item.label.trim().length).toBeGreaterThan(0)
      }
    }

    expect(itemIds.has("awaiting")).toBe(true)
    expect(itemIds.has("my-tasks")).toBe(true)
  })
})
