// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import type * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useMobileMessageGestures } from "@/hooks/use-mobile-message-gestures"

function makeTouchEvent(points: Array<{ clientX: number; clientY: number }>) {
  return { touches: points } as unknown as React.TouchEvent
}

describe("useMobileMessageGestures", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("disables touch handlers and resets state when enabled is false", () => {
    const onLongPress = vi.fn()
    const onSwipeReply = vi.fn()
    const { result } = renderHook(() =>
      useMobileMessageGestures({ enabled: false, onLongPress, onSwipeReply })
    )

    expect(result.current.touchHandlers).toBeUndefined()
    expect(result.current.swipeOffsetX).toBe(0)
    expect(result.current.isSwiping).toBe(false)
    expect(result.current.isReplyReady).toBe(false)
  })

  it("fires onLongPress after 420ms and suppresses the subsequent click", () => {
    const onLongPress = vi.fn()
    const onSwipeReply = vi.fn()
    const { result } = renderHook(() =>
      useMobileMessageGestures({ enabled: true, onLongPress, onSwipeReply })
    )

    act(() => {
      result.current.touchHandlers?.onTouchStart(makeTouchEvent([{ clientX: 50, clientY: 50 }]))
      vi.advanceTimersByTime(419)
    })
    expect(onLongPress).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(onLongPress).toHaveBeenCalledTimes(1)

    const preventDefault = vi.fn()
    const stopPropagation = vi.fn()
    act(() => {
      result.current.touchHandlers?.onClickCapture({
        preventDefault,
        stopPropagation,
      } as unknown as React.MouseEvent)
    })
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(stopPropagation).toHaveBeenCalledTimes(1)
  })

  it("tracks horizontal swipe, clamps resistance past 44px, and triggers onSwipeReply on touchEnd", () => {
    const onLongPress = vi.fn()
    const onSwipeReply = vi.fn()
    const { result } = renderHook(() =>
      useMobileMessageGestures({ enabled: true, onLongPress, onSwipeReply })
    )

    act(() => {
      result.current.touchHandlers?.onTouchStart(makeTouchEvent([{ clientX: 10, clientY: 20 }]))
      result.current.touchHandlers?.onTouchMove(makeTouchEvent([{ clientX: 64, clientY: 22 }]))
    })
    expect(result.current.isSwiping).toBe(true)
    expect(result.current.swipeOffsetX).toBeCloseTo(47.5, 4)
    expect(result.current.isReplyReady).toBe(true)

    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(onLongPress).not.toHaveBeenCalled()

    act(() => {
      result.current.touchHandlers?.onTouchEnd()
    })
    expect(onSwipeReply).toHaveBeenCalledTimes(1)
    expect(result.current.isSwiping).toBe(false)
    expect(result.current.swipeOffsetX).toBe(0)
  })

  it("cancels swipe on vertical scroll and does not trigger reply on touchCancel or multi-touch", () => {
    const onLongPress = vi.fn()
    const onSwipeReply = vi.fn()
    const { result } = renderHook(() =>
      useMobileMessageGestures({ enabled: true, onLongPress, onSwipeReply })
    )

    act(() => {
      result.current.touchHandlers?.onTouchStart(
        makeTouchEvent([
          { clientX: 0, clientY: 0 },
          { clientX: 10, clientY: 10 },
        ])
      )
      vi.advanceTimersByTime(500)
    })
    expect(onLongPress).not.toHaveBeenCalled()

    act(() => {
      result.current.touchHandlers?.onTouchStart(makeTouchEvent([{ clientX: 10, clientY: 10 }]))
      result.current.touchHandlers?.onTouchMove(makeTouchEvent([{ clientX: 12, clientY: 40 }]))
      result.current.touchHandlers?.onTouchEnd()
    })
    expect(result.current.isSwiping).toBe(false)
    expect(onSwipeReply).not.toHaveBeenCalled()

    act(() => {
      result.current.touchHandlers?.onTouchStart(makeTouchEvent([{ clientX: 0, clientY: 0 }]))
      result.current.touchHandlers?.onTouchMove(makeTouchEvent([{ clientX: 80, clientY: 0 }]))
      result.current.touchHandlers?.onTouchCancel()
    })
    expect(onSwipeReply).not.toHaveBeenCalled()
    expect(result.current.swipeOffsetX).toBe(0)
  })
})
