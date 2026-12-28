import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MockShellAdapter } from "@/adapters/shell-adapter"
import { INITIAL_NOTIFICATIONS } from "@/adapters/shell-mock-notifications"

describe("adapters/shell-adapter - MockShellAdapter", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns bootstrap data with matching authorizedModulesCount and valid defaultModuleId", async () => {
    const adapter = new MockShellAdapter()
    const promise = adapter.getBootstrapData()
    await vi.runAllTimersAsync()
    const data = await promise

    expect(data.modules.length).toBeGreaterThan(0)
    expect(data.tenant.authorizedModulesCount).toBe(data.modules.length)
    expect(data.modules.some((m) => m.id === data.defaultModuleId)).toBe(true)
    expect(data.quickActions.length).toBeGreaterThan(0)

    const moduleIds = new Set<string>()
    for (const mod of data.modules) {
      expect(moduleIds.has(mod.id)).toBe(false)
      moduleIds.add(mod.id)
    }
  })

  it("isolates bootstrap modules and quickActions from caller mutation", async () => {
    const adapter = new MockShellAdapter()
    const firstPromise = adapter.getBootstrapData()
    await vi.runAllTimersAsync()
    const first = await firstPromise

    const originalModuleName = first.modules[0].name
    const originalActionLabel = first.quickActions[0].label
    first.modules[0].name = "MUTATED_MODULE"
    first.quickActions[0].label = "MUTATED_ACTION"

    const secondPromise = adapter.getBootstrapData()
    await vi.runAllTimersAsync()
    const second = await secondPromise

    expect(second.modules[0].name).toBe(originalModuleName)
    expect(second.quickActions[0].label).toBe(originalActionLabel)
  })

  it("returns deep-cloned notifications isolated from caller mutation", async () => {
    const adapter = new MockShellAdapter()
    const firstPromise = adapter.getNotifications()
    await vi.runAllTimersAsync()
    const first = await firstPromise

    expect(first).toHaveLength(INITIAL_NOTIFICATIONS.length)
    first[0].title = "MUTATED_TITLE"

    const secondPromise = adapter.getNotifications()
    await vi.runAllTimersAsync()
    const second = await secondPromise
    expect(second[0].title).not.toBe("MUTATED_TITLE")
  })

  it("marks a single notification read and ignores unknown notification IDs", async () => {
    const adapter = new MockShellAdapter()
    await adapter.markNotificationRead("notif-1")
    await adapter.markNotificationRead("non-existent-id")

    const promise = adapter.getNotifications()
    await vi.runAllTimersAsync()
    const list = await promise

    expect(list.find((n) => n.id === "notif-1")?.read).toBe(true)
    expect(list.find((n) => n.id === "notif-2")?.read).toBe(false)
  })

  it("marks all notifications read", async () => {
    const adapter = new MockShellAdapter()
    await adapter.markAllNotificationsRead()

    const promise = adapter.getNotifications()
    await vi.runAllTimersAsync()
    const list = await promise

    expect(list.every((n) => n.read)).toBe(true)
  })

  it("validates every quick action has either a root-relative targetPath or a known actionType", async () => {
    const adapter = new MockShellAdapter()
    const promise = adapter.getBootstrapData()
    await vi.runAllTimersAsync()
    const data = await promise

    const actionIds = new Set<string>()
    for (const action of data.quickActions) {
      expect(actionIds.has(action.id)).toBe(false)
      actionIds.add(action.id)
      const hasValidPath =
        typeof action.targetPath === "string" && action.targetPath.startsWith("/")
      const hasValidActionType =
        action.actionType === "toggle-theme" || action.actionType === "open-notifications"
      expect(hasValidPath || hasValidActionType).toBe(true)
    }
  })
})
