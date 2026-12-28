// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useElementVisibility } from "@/hooks/use-element-visibility"

interface MockObserverInstance {
  observe: ReturnType<typeof vi.fn>
  unobserve: ReturnType<typeof vi.fn>
  disconnect: ReturnType<typeof vi.fn>
  callback: IntersectionObserverCallback
}

function installMockIntersectionObserver() {
  const instances: MockObserverInstance[] = []
  class MockIntersectionObserver {
    public readonly observe = vi.fn()
    public readonly unobserve = vi.fn()
    public readonly disconnect = vi.fn()
    public readonly callback: IntersectionObserverCallback

    public constructor(callback: IntersectionObserverCallback) {
      this.callback = callback
      instances.push(this)
    }
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver)
  return {
    instances,
    trigger(target: Element, isIntersecting: boolean) {
      const latest = instances.at(-1)
      if (!latest) {
        throw new Error("No IntersectionObserver instance created")
      }
      latest.callback(
        [{ target, isIntersecting } as IntersectionObserverEntry],
        latest as unknown as IntersectionObserver
      )
    },
  }
}

describe("useElementVisibility", () => {
  afterEach(() => {
    cleanup()
  })

  it("tracks visibility and retains hasBeenVisible after element leaves viewport", () => {
    const io = installMockIntersectionObserver()
    const el = document.createElement("div")
    const { result, unmount } = renderHook(() => useElementVisibility<HTMLDivElement>())

    expect(result.current.isVisible).toBe(false)
    expect(result.current.hasBeenVisible).toBe(false)

    act(() => {
      result.current.ref(el)
    })
    expect(io.instances).toHaveLength(1)
    expect(io.instances[0].observe).toHaveBeenCalledWith(el)

    act(() => {
      io.trigger(el, true)
    })
    expect(result.current.isVisible).toBe(true)
    expect(result.current.hasBeenVisible).toBe(true)

    act(() => {
      io.trigger(el, false)
    })
    expect(result.current.isVisible).toBe(false)
    expect(result.current.hasBeenVisible).toBe(true)

    unmount()
    expect(io.instances[0].unobserve).toHaveBeenCalledWith(el)
    expect(io.instances[0].disconnect).toHaveBeenCalledTimes(1)
  })

  it("resets observed visibility when ref changes to a different element", () => {
    const io = installMockIntersectionObserver()
    const first = document.createElement("div")
    const second = document.createElement("div")
    const { result } = renderHook(() => useElementVisibility<HTMLDivElement>())

    act(() => {
      result.current.ref(first)
    })
    act(() => {
      io.trigger(first, true)
    })
    expect(result.current.hasBeenVisible).toBe(true)

    act(() => {
      result.current.ref(second)
    })
    expect(result.current.isVisible).toBe(false)
    expect(result.current.hasBeenVisible).toBe(false)
    expect(io.instances[0].unobserve).toHaveBeenCalledWith(first)
    expect(io.instances[0].observe).toHaveBeenCalledWith(second)
  })

  it("treats attached elements as visible when IntersectionObserver is unavailable", () => {
    vi.stubGlobal("IntersectionObserver", undefined)
    const el = document.createElement("div")
    const { result } = renderHook(() => useElementVisibility<HTMLDivElement>())

    expect(result.current.isVisible).toBe(false)
    expect(result.current.hasBeenVisible).toBe(false)

    act(() => {
      result.current.ref(el)
    })
    expect(result.current.isVisible).toBe(true)
    expect(result.current.hasBeenVisible).toBe(true)

    act(() => {
      result.current.ref(null)
    })
    expect(result.current.isVisible).toBe(false)
    expect(result.current.hasBeenVisible).toBe(false)
  })
})
