// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useNavigationLoading, useSplashState } from "@/hooks/use-loading-progress"

describe("useSplashState", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
  })

  it("advances splash progress while not ready", () => {
    const { result } = renderHook(() => useSplashState(false))
    expect(result.current).toEqual({
      mounted: true,
      visible: true,
      progress: 24,
      statusText: "Initializing workspace...",
    })

    act(() => {
      vi.advanceTimersByTime(160)
    })
    expect(result.current.progress).toBe(56)
    expect(result.current.statusText).toBe("Loading authorized modules...")

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(result.current.progress).toBe(82)
    expect(result.current.statusText).toBe("Preparing navigation shell...")
  })

  it("completes, fades out, and unmounts when ready", () => {
    const { result } = renderHook(({ ready }: { ready: boolean }) => useSplashState(ready), {
      initialProps: { ready: false },
    })

    act(() => {
      vi.advanceTimersByTime(0)
    })
    const { rerender } = renderHook(({ ready }: { ready: boolean }) => useSplashState(ready), {
      initialProps: { ready: true },
    })
    expect(result.current.mounted).toBe(true)

    act(() => {
      vi.advanceTimersByTime(0)
    })
    rerender({ ready: true })

    act(() => {
      vi.advanceTimersByTime(180)
    })
    act(() => {
      vi.advanceTimersByTime(320)
    })

    const finished = renderHook(() => useSplashState(true))
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(finished.result.current.progress).toBe(100)
    expect(finished.result.current.statusText).toBe("Workspace ready")
    expect(finished.result.current.visible).toBe(true)

    act(() => {
      vi.advanceTimersByTime(180)
    })
    expect(finished.result.current.visible).toBe(false)
    expect(finished.result.current.mounted).toBe(true)

    act(() => {
      vi.advanceTimersByTime(320)
    })
    expect(finished.result.current.mounted).toBe(false)
  })
})

describe("useNavigationLoading", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
  })

  it("shows and completes the bar on pathname change when not busy", () => {
    const { result, rerender } = renderHook(
      ({ pathname, isBusy }: { pathname: string; isBusy: boolean }) =>
        useNavigationLoading(pathname, isBusy),
      { initialProps: { pathname: "/home", isBusy: false } }
    )

    expect(result.current).toEqual({
      isLoading: false,
      barVisible: false,
      progress: 0,
    })

    rerender({ pathname: "/chat", isBusy: false })
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(result.current).toEqual({
      isLoading: true,
      barVisible: true,
      progress: 55,
    })

    act(() => {
      vi.advanceTimersByTime(90)
    })
    expect(result.current.progress).toBe(92)

    act(() => {
      vi.advanceTimersByTime(90)
    })
    expect(result.current).toEqual({
      isLoading: false,
      barVisible: true,
      progress: 100,
    })

    act(() => {
      vi.advanceTimersByTime(180)
    })
    expect(result.current).toEqual({
      isLoading: false,
      barVisible: false,
      progress: 0,
    })
  })

  it("holds progress while busy and finishes once idle", () => {
    const { result, rerender } = renderHook(
      ({ pathname, isBusy }: { pathname: string; isBusy: boolean }) =>
        useNavigationLoading(pathname, isBusy),
      { initialProps: { pathname: "/files", isBusy: true } }
    )

    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(result.current).toEqual({
      isLoading: true,
      barVisible: true,
      progress: 35,
    })

    act(() => {
      vi.advanceTimersByTime(90)
    })
    expect(result.current.progress).toBe(78)

    rerender({ pathname: "/files", isBusy: false })
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(result.current).toEqual({
      isLoading: false,
      barVisible: true,
      progress: 100,
    })

    act(() => {
      vi.advanceTimersByTime(220)
    })
    expect(result.current).toEqual({
      isLoading: false,
      barVisible: false,
      progress: 0,
    })
  })
})
