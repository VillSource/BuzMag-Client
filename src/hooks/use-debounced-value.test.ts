// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

describe("useDebouncedValue", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
  })

  it("returns the initial value immediately and updates after the default 250ms delay", () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value),
      { initialProps: { value: "initial" } }
    )
    expect(result.current).toBe("initial")

    rerender({ value: "updated" })
    expect(result.current).toBe("initial")

    act(() => {
      vi.advanceTimersByTime(249)
    })
    expect(result.current).toBe("initial")

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe("updated")
  })

  it("resets the timer on rapid changes so only the latest value settles", () => {
    const { result, rerender } = renderHook(
      ({ value, delayMs }: { value: string; delayMs: number }) => useDebouncedValue(value, delayMs),
      { initialProps: { value: "a", delayMs: 100 } }
    )

    rerender({ value: "b", delayMs: 100 })
    act(() => {
      vi.advanceTimersByTime(80)
    })
    rerender({ value: "c", delayMs: 100 })
    act(() => {
      vi.advanceTimersByTime(80)
    })
    expect(result.current).toBe("a")

    act(() => {
      vi.advanceTimersByTime(20)
    })
    expect(result.current).toBe("c")
  })

  it("supports zero delay and cleans up pending timers on unmount", () => {
    const clearTimeoutSpy = vi.spyOn(window, "clearTimeout")
    const { result, rerender, unmount } = renderHook(
      ({ value, delayMs }: { value: number; delayMs: number }) => useDebouncedValue(value, delayMs),
      { initialProps: { value: 1, delayMs: 0 } }
    )

    rerender({ value: 2, delayMs: 0 })
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(result.current).toBe(2)

    rerender({ value: 3, delayMs: 500 })
    unmount()
    expect(clearTimeoutSpy).toHaveBeenCalled()
  })
})
