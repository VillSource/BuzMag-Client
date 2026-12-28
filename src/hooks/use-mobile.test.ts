// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useIsMobile } from "@/hooks/use-mobile"

type MediaChangeListener = () => void

function createMatchMediaStub() {
  const listeners = new Set<MediaChangeListener>()
  const addEventListener = vi.fn((_event: string, listener: MediaChangeListener) => {
    listeners.add(listener)
  })
  const removeEventListener = vi.fn((_event: string, listener: MediaChangeListener) => {
    listeners.delete(listener)
  })
  const matchMedia = vi.fn((query: string) => ({
    matches: window.innerWidth < 768,
    media: query,
    onchange: null,
    addEventListener,
    removeEventListener,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  return {
    matchMedia,
    addEventListener,
    removeEventListener,
    emitChange: () => {
      for (const listener of listeners) {
        listener()
      }
    },
    listenerCount: () => listeners.size,
  }
}

function setInnerWidth(width: number) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  })
}

describe("useIsMobile", () => {
  let mediaStub: ReturnType<typeof createMatchMediaStub>

  beforeEach(() => {
    mediaStub = createMatchMediaStub()
    vi.stubGlobal("matchMedia", mediaStub.matchMedia)
    setInnerWidth(1024)
  })

  afterEach(() => {
    cleanup()
  })

  it("returns false at desktop width and true below the 768px breakpoint", () => {
    setInnerWidth(1024)
    const { result, unmount } = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
    unmount()

    setInnerWidth(768)
    const boundary = renderHook(() => useIsMobile())
    expect(boundary.result.current).toBe(false)
    boundary.unmount()

    setInnerWidth(767)
    const mobile = renderHook(() => useIsMobile())
    expect(mobile.result.current).toBe(true)
  })

  it("reacts to matchMedia change events across the breakpoint", () => {
    setInnerWidth(1200)
    const { result } = renderHook(() => useIsMobile())
    expect(result.current).toBe(false)
    expect(mediaStub.matchMedia).toHaveBeenCalledWith("(max-width: 767px)")

    act(() => {
      setInnerWidth(390)
      mediaStub.emitChange()
    })
    expect(result.current).toBe(true)

    act(() => {
      setInnerWidth(900)
      mediaStub.emitChange()
    })
    expect(result.current).toBe(false)
  })

  it("removes the change listener on unmount", () => {
    const { unmount } = renderHook(() => useIsMobile())
    expect(mediaStub.addEventListener).toHaveBeenCalledWith("change", expect.any(Function))
    expect(mediaStub.listenerCount()).toBe(1)

    unmount()
    expect(mediaStub.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function))
    expect(mediaStub.listenerCount()).toBe(0)
  })
})
