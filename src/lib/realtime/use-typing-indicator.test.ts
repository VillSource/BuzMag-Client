import { afterEach, describe, expect, it, vi } from "vitest"
import { typingIndicatorStore } from "@/lib/realtime/use-typing-indicator"

describe("typingIndicatorStore (black-box)", () => {
  afterEach(() => {
    typingIndicatorStore.clearUserTyping("ch-t1", "u1")
    typingIndicatorStore.clearUserTyping("ch-t1", "u2")
    vi.useRealTimers()
  })

  it("tracks typing users per channel, ignores blanks, deduplicates, and expires after 4.5s", () => {
    vi.useFakeTimers()
    const listener = vi.fn()
    const unsub = typingIndicatorStore.subscribe(listener)

    typingIndicatorStore.markTyping("", "u1")
    typingIndicatorStore.markTyping("ch-t1", "")
    expect(listener).not.toHaveBeenCalled()

    typingIndicatorStore.markTyping("ch-t1", "u1")
    expect(typingIndicatorStore.getSnapshot()["ch-t1"]).toEqual(["u1"])
    expect(listener).toHaveBeenCalledTimes(1)

    // Repeat mark resets timer without emitting duplicate notification
    vi.advanceTimersByTime(3_000)
    typingIndicatorStore.markTyping("ch-t1", "u1")
    expect(listener).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(3_000)
    expect(typingIndicatorStore.getSnapshot()["ch-t1"]).toEqual(["u1"])

    vi.advanceTimersByTime(1_500)
    expect(typingIndicatorStore.getSnapshot()["ch-t1"]).toBeUndefined()
    expect(listener).toHaveBeenCalledTimes(2)

    unsub()
  })

  it("clearUserTyping removes only target user and ignores non-typing users", () => {
    const listener = vi.fn()
    const unsub = typingIndicatorStore.subscribe(listener)

    typingIndicatorStore.clearUserTyping("ch-t1", "ghost")
    expect(listener).not.toHaveBeenCalled()

    typingIndicatorStore.markTyping("ch-t1", "u1")
    typingIndicatorStore.markTyping("ch-t1", "u2")
    typingIndicatorStore.clearUserTyping("ch-t1", "u1")
    expect(typingIndicatorStore.getSnapshot()["ch-t1"]).toEqual(["u2"])

    unsub()
  })
})
