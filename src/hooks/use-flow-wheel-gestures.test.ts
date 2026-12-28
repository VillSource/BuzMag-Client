// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { getViewportMock, setViewportMock } = vi.hoisted(() => ({
  getViewportMock: vi.fn(),
  setViewportMock: vi.fn(),
}))

vi.mock("@xyflow/react", () => ({
  useReactFlow: () => ({
    getViewport: getViewportMock,
    setViewport: setViewportMock,
  }),
}))

import { useFlowWheelGestures } from "@/hooks/use-flow-wheel-gestures"

function dispatchWheel(
  target: EventTarget,
  init: WheelEventInit & { wheelDeltaY?: number; timeStamp?: number }
) {
  const event = new WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  if (init.wheelDeltaY !== undefined) {
    Object.defineProperty(event, "wheelDeltaY", { value: init.wheelDeltaY })
  }
  if (init.timeStamp !== undefined) {
    Object.defineProperty(event, "timeStamp", { value: init.timeStamp })
  }
  target.dispatchEvent(event)
  return event
}

describe("useFlowWheelGestures", () => {
  let container: HTMLDivElement

  beforeEach(() => {
    container = document.createElement("div")
    container.getBoundingClientRect = vi.fn(() => ({
      left: 10,
      top: 20,
      width: 500,
      height: 400,
      right: 510,
      bottom: 420,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    }))
    document.body.appendChild(container)
    getViewportMock.mockReset().mockReturnValue({ x: 0, y: 0, zoom: 1 })
    setViewportMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    container.remove()
  })

  it("zooms around pointer for ctrl/meta pinch wheel events and clamps to min/max zoom", () => {
    const containerRef = { current: container }
    renderHook(() => useFlowWheelGestures({ containerRef, minZoom: 0.5, maxZoom: 1.1 }))

    const zoomIn = dispatchWheel(container, {
      ctrlKey: true,
      deltaY: -100,
      clientX: 110,
      clientY: 120,
    })
    expect(zoomIn.defaultPrevented).toBe(true)
    expect(setViewportMock).toHaveBeenCalledTimes(1)
    const call = setViewportMock.mock.calls[0][0] as { x: number; y: number; zoom: number }
    expect(call.zoom).toBeCloseTo(1.1, 5)
    expect(call.x).toBeCloseTo(-10, 5)
    expect(call.y).toBeCloseTo(-10, 5)
  })

  it("zooms for discrete mouse wheel notches but skips shift-scroll, trackpad scroll, and blocked zones", () => {
    const blocked = document.createElement("div")
    blocked.className = "nowheel"
    container.appendChild(blocked)

    const containerRef = { current: container }
    renderHook(() => useFlowWheelGestures({ containerRef, minZoom: 0.2, maxZoom: 4 }))

    const shiftEvent = dispatchWheel(container, { shiftKey: true, deltaY: -120 })
    expect(shiftEvent.defaultPrevented).toBe(false)

    const blockedEvent = dispatchWheel(blocked, { ctrlKey: true, deltaY: -120 })
    expect(blockedEvent.defaultPrevented).toBe(false)

    const zeroEvent = dispatchWheel(container, { ctrlKey: true, deltaY: 0 })
    expect(zeroEvent.defaultPrevented).toBe(false)

    const trackpadEvent = dispatchWheel(container, { deltaX: 5, deltaY: -12 })
    expect(trackpadEvent.defaultPrevented).toBe(false)

    vi.useFakeTimers()
    vi.advanceTimersByTime(500)
    const mouseEvent = dispatchWheel(container, {
      deltaY: -120,
      wheelDeltaY: 120,
      clientX: 10,
      clientY: 20,
    })
    expect(mouseEvent.defaultPrevented).toBe(true)
    expect(setViewportMock).toHaveBeenCalledTimes(1)
  })

  it("does not call setViewport when zoom is already clamped and removes listener on unmount", () => {
    getViewportMock.mockReturnValue({ x: 0, y: 0, zoom: 2 })
    const removeSpy = vi.spyOn(container, "removeEventListener")
    const containerRef = { current: container }
    const { unmount } = renderHook(() =>
      useFlowWheelGestures({ containerRef, minZoom: 0.5, maxZoom: 2 })
    )

    dispatchWheel(container, { ctrlKey: true, deltaY: -100, deltaMode: 1 })
    expect(setViewportMock).not.toHaveBeenCalled()

    unmount()
    expect(removeSpy).toHaveBeenCalledWith("wheel", expect.any(Function), {
      capture: true,
    })
  })
})
