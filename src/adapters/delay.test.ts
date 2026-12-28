import { afterEach, describe, expect, it, vi } from "vitest"
import { simulateLatency } from "@/adapters/delay"

describe("adapters/delay - simulateLatency", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("resolves immediately without scheduling a timer when ms is 0", async () => {
    vi.useFakeTimers()
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout")

    await simulateLatency(0)

    expect(setTimeoutSpy).not.toHaveBeenCalled()
    setTimeoutSpy.mockRestore()
  })

  it("resolves immediately without scheduling a timer when ms is negative", async () => {
    vi.useFakeTimers()
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout")

    await simulateLatency(-50)

    expect(setTimeoutSpy).not.toHaveBeenCalled()
    setTimeoutSpy.mockRestore()
  })

  it("resolves immediately without scheduling a timer when ms is NaN", async () => {
    vi.useFakeTimers()
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout")

    const pending = simulateLatency(Number.NaN)
    const scheduledCount = setTimeoutSpy.mock.calls.length
    await vi.runAllTimersAsync()
    await pending

    setTimeoutSpy.mockRestore()
    expect(scheduledCount).toBe(0)
  })

  it("resolves after the requested delay in milliseconds", async () => {
    vi.useFakeTimers()
    let resolved = false

    const pending = simulateLatency(250).then(() => {
      resolved = true
    })

    expect(resolved).toBe(false)
    await vi.advanceTimersByTimeAsync(249)
    expect(resolved).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await pending
    expect(resolved).toBe(true)
  })
})
