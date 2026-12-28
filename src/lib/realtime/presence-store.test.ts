import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({
  getAccessToken: vi.fn().mockResolvedValue(null),
}))

import { presenceStore } from "@/lib/realtime/presence-store"

describe("presenceStore (black-box)", () => {
  it("updates presence snapshot immutably, skips no-ops, and notifies subscribers", () => {
    const listener = vi.fn()
    const unsub = presenceStore.subscribe(listener)
    const before = presenceStore.getSnapshot()

    presenceStore.setUserOnline("", true)
    expect(listener).not.toHaveBeenCalled()

    presenceStore.setUserOnline("u-pres-1", true)
    expect(presenceStore.getSnapshot()["u-pres-1"]).toBe(true)
    expect(presenceStore.getSnapshot()).not.toBe(before)
    expect(listener).toHaveBeenCalledTimes(1)

    // Duplicate state -> no emit
    presenceStore.setUserOnline("u-pres-1", true)
    expect(listener).toHaveBeenCalledTimes(1)

    // Batch merge updates only changed entries and ignores empty userIds
    presenceStore.mergeBatch([
      { userId: "", online: true },
      { userId: "u-pres-1", online: true },
      { userId: "u-pres-2", online: false },
    ])
    expect(presenceStore.getSnapshot()["u-pres-2"]).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)

    // Unchanging batch -> no emit
    presenceStore.mergeBatch([{ userId: "u-pres-2", online: false }])
    expect(listener).toHaveBeenCalledTimes(2)

    unsub()
    presenceStore.setUserOnline("u-pres-1", false)
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
