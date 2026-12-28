import { describe, expect, it } from "vitest"
import { INITIAL_NOTIFICATIONS } from "@/adapters/shell-mock-notifications"
import { MORE_MOCK_MODULES } from "@/adapters/shell-mock-more-modules"
import { PRIMARY_MOCK_MODULES } from "@/adapters/shell-mock-primary-modules"

const ALL_MODULES = [...PRIMARY_MOCK_MODULES, ...MORE_MOCK_MODULES]

describe("adapters/shell-mock-notifications", () => {
  it("has unique notification IDs with non-empty title, description, and timestamp", () => {
    expect(INITIAL_NOTIFICATIONS.length).toBeGreaterThan(0)
    const ids = new Set<string>()

    for (const notification of INITIAL_NOTIFICATIONS) {
      expect(notification.id.trim().length).toBeGreaterThan(0)
      expect(ids.has(notification.id)).toBe(false)
      ids.add(notification.id)
      expect(notification.title.trim().length).toBeGreaterThan(0)
      expect(notification.description.trim().length).toBeGreaterThan(0)
      expect(notification.timestamp.trim().length).toBeGreaterThan(0)
      expect(typeof notification.read).toBe("boolean")
    }
  })

  it("references only existing moduleIds and menuIds in mock modules", () => {
    const moduleMenuMap = new Map<string, Set<string>>()
    for (const mod of ALL_MODULES) {
      const menuIds = new Set<string>()
      for (const section of mod.sections) {
        for (const item of section.items) {
          menuIds.add(item.id)
        }
      }
      moduleMenuMap.set(mod.id, menuIds)
    }

    const brokenLinks: string[] = []
    for (const notification of INITIAL_NOTIFICATIONS) {
      if (!notification.moduleId) {
        continue
      }
      const validMenus = moduleMenuMap.get(notification.moduleId)
      if (!validMenus) {
        brokenLinks.push(`${notification.id}: unknown moduleId "${notification.moduleId}"`)
        continue
      }
      if (notification.menuId && !validMenus.has(notification.menuId)) {
        brokenLinks.push(
          `${notification.id}: unknown menuId "${notification.menuId}" in module "${notification.moduleId}"`
        )
      }
    }

    expect(brokenLinks).toEqual([])
  })
})
