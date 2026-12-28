// @vitest-environment jsdom
import * as React from "react"
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  RealtimeContext,
  useRealtime,
  useRealtimeEvent,
  type RealtimeContextValue,
} from "@/lib/realtime/realtime-context"

function makeRealtimeValue(overrides: Partial<RealtimeContextValue> = {}): RealtimeContextValue {
  return {
    status: "connected",
    connectionId: "conn-1",
    error: null,
    isConnected: true,
    isReconnecting: false,
    hubUrl: "https://example.test/hub",
    on: vi.fn(() => vi.fn()),
    invoke: vi.fn().mockResolvedValue(undefined),
    send: vi.fn().mockResolvedValue(undefined),
    reconnect: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

describe("realtime-context (black-box)", () => {
  afterEach(() => {
    cleanup()
  })

  it("throws a clear error when useRealtime is called outside RealtimeProvider", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      expect(() => renderHook(() => useRealtime())).toThrow(
        "useRealtime must be used within RealtimeProvider"
      )
    } finally {
      consoleErrorSpy.mockRestore()
    }
  })

  it("returns context value when rendered inside RealtimeContext.Provider", () => {
    const value = makeRealtimeValue({ connectionId: "conn-abc" })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
    )

    const { result } = renderHook(() => useRealtime(), { wrapper })
    expect(result.current).toBe(value)
    expect(result.current.connectionId).toBe("conn-abc")
  })

  it("useRealtimeEvent subscribes, forwards to latest handler without resubscribing, and unsubscribes on unmount", () => {
    const dispose = vi.fn()
    let registered: ((...args: [string]) => void) | undefined
    const on = vi.fn((_event: string, cb: (...args: unknown[]) => void) => {
      registered = cb as (...args: [string]) => void
      return dispose
    })
    const value = makeRealtimeValue({ on })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
    )

    const firstHandler = vi.fn()
    const secondHandler = vi.fn()

    const { rerender, unmount } = renderHook(
      ({ handler }) => useRealtimeEvent<[string]>("TestEvent", handler, true),
      { wrapper, initialProps: { handler: firstHandler } }
    )

    expect(on).toHaveBeenCalledTimes(1)
    expect(on).toHaveBeenCalledWith("TestEvent", expect.any(Function))

    registered?.("payload-1")
    expect(firstHandler).toHaveBeenCalledWith("payload-1")

    rerender({ handler: secondHandler })
    expect(on).toHaveBeenCalledTimes(1)

    registered?.("payload-2")
    expect(secondHandler).toHaveBeenCalledWith("payload-2")
    expect(firstHandler).toHaveBeenCalledTimes(1)

    unmount()
    expect(dispose).toHaveBeenCalledTimes(1)
  })

  it("useRealtimeEvent does not subscribe when enabled is false", () => {
    const on = vi.fn(() => vi.fn())
    const value = makeRealtimeValue({ on })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
    )

    renderHook(() => useRealtimeEvent("DisabledEvent", vi.fn(), false), { wrapper })
    expect(on).not.toHaveBeenCalled()
  })
})
