// @vitest-environment jsdom
import * as React from "react"
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { APP_HUB_EVENTS, APP_HUB_METHODS } from "@/lib/realtime/app-hub-events"
import { RealtimeContext, type RealtimeContextValue } from "@/lib/realtime/realtime-context"
import {
  useAppHubEvent,
  useAppHubEventHandlers,
  useAppHubMethods,
  useChannelRealtimeRoom,
} from "@/lib/realtime/use-app-hub"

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

describe("use-app-hub (black-box)", () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("useAppHubEvent delegates subscription to RealtimeContext", () => {
    const dispose = vi.fn()
    let registered: ((payload: { userId: string; online: boolean }) => void) | undefined
    const on = vi.fn((_event: string, cb: (...args: unknown[]) => void) => {
      registered = cb as (payload: { userId: string; online: boolean }) => void
      return dispose
    })
    const ctx = makeRealtimeValue({ on })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={ctx}>{children}</RealtimeContext.Provider>
    )

    const handler = vi.fn()
    const { unmount } = renderHook(() => useAppHubEvent(APP_HUB_EVENTS.PresenceChanged, handler), {
      wrapper,
    })

    registered?.({ userId: "u-1", online: true })
    expect(handler).toHaveBeenCalledWith({ userId: "u-1", online: true })

    unmount()
    expect(dispose).toHaveBeenCalledTimes(1)
  })

  it("useAppHubEventHandlers subscribes to all events, uses latest handlers, and cleans up", () => {
    const disposers: Array<ReturnType<typeof vi.fn>> = []
    const listeners = new Map<string, (...args: unknown[]) => void>()
    const on = vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      listeners.set(event, cb)
      const dispose = vi.fn()
      disposers.push(dispose)
      return dispose
    })
    const ctx = makeRealtimeValue({ on })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={ctx}>{children}</RealtimeContext.Provider>
    )

    const firstPresence = vi.fn()
    const secondPresence = vi.fn()

    const { rerender, unmount } = renderHook(
      ({ handlers }) => useAppHubEventHandlers(handlers, true),
      {
        wrapper,
        initialProps: {
          handlers: { [APP_HUB_EVENTS.PresenceChanged]: firstPresence },
        },
      }
    )

    expect(on).toHaveBeenCalledTimes(Object.values(APP_HUB_EVENTS).length)

    listeners.get(APP_HUB_EVENTS.PresenceChanged)?.({ userId: "u-1", online: true })
    expect(firstPresence).toHaveBeenCalledWith({ userId: "u-1", online: true })

    rerender({ handlers: { [APP_HUB_EVENTS.PresenceChanged]: secondPresence } })
    listeners.get(APP_HUB_EVENTS.PresenceChanged)?.({ userId: "u-1", online: false })
    expect(secondPresence).toHaveBeenCalledWith({ userId: "u-1", online: false })
    expect(firstPresence).toHaveBeenCalledTimes(1)

    unmount()
    for (const d of disposers) {
      expect(d).toHaveBeenCalledTimes(1)
    }
  })

  it("useAppHubEventHandlers skips subscribing when enabled is false", () => {
    const on = vi.fn(() => vi.fn())
    const ctx = makeRealtimeValue({ on })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={ctx}>{children}</RealtimeContext.Provider>
    )

    renderHook(() => useAppHubEventHandlers({}, false), { wrapper })
    expect(on).not.toHaveBeenCalled()
  })

  it("useAppHubMethods guards disconnected/blank calls, swallows transient errors, and throttles typing", async () => {
    vi.useFakeTimers()
    const invoke = vi.fn().mockResolvedValue(undefined)
    let currentValue = makeRealtimeValue({ isConnected: false, invoke })

    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={currentValue}>{children}</RealtimeContext.Provider>
    )

    const { result, rerender } = renderHook(() => useAppHubMethods(), { wrapper })

    await act(async () => {
      await result.current.joinChannel("ch-1")
      await result.current.sendTyping("ch-1")
    })
    expect(invoke).not.toHaveBeenCalled()

    currentValue = makeRealtimeValue({ isConnected: true, invoke })
    rerender()

    await act(async () => {
      await result.current.joinChannel("")
      await result.current.sendTyping("")
    })
    expect(invoke).not.toHaveBeenCalled()

    invoke.mockRejectedValueOnce(new Error("transient reconnect error"))
    await act(async () => {
      await result.current.joinChannel("ch-1")
    })
    expect(invoke).toHaveBeenCalledWith(APP_HUB_METHODS.JoinChannel, "ch-1")

    invoke.mockClear()
    await act(async () => {
      await result.current.sendTyping("ch-1")
      await result.current.sendTyping("ch-1")
    })
    expect(invoke).toHaveBeenCalledTimes(1)
    expect(invoke).toHaveBeenCalledWith(APP_HUB_METHODS.Typing, "ch-1")

    vi.advanceTimersByTime(3_000)
    await act(async () => {
      await result.current.sendTyping("ch-1")
    })
    expect(invoke).toHaveBeenCalledTimes(2)
  })

  it("useChannelRealtimeRoom joins channel on connect and rejoins on connectionId change", () => {
    const invoke = vi.fn().mockResolvedValue(undefined)
    let value = makeRealtimeValue({ isConnected: false, connectionId: null, invoke })

    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
    )

    const { rerender } = renderHook(({ channelId }) => useChannelRealtimeRoom(channelId), {
      wrapper,
      initialProps: { channelId: "ch-1" as string | undefined },
    })
    expect(invoke).not.toHaveBeenCalled()

    value = makeRealtimeValue({ isConnected: true, connectionId: "conn-1", invoke })
    rerender({ channelId: "ch-1" })
    expect(invoke).toHaveBeenCalledTimes(1)
    expect(invoke).toHaveBeenCalledWith(APP_HUB_METHODS.JoinChannel, "ch-1")

    value = makeRealtimeValue({ isConnected: true, connectionId: "conn-2", invoke })
    rerender({ channelId: "ch-1" })
    expect(invoke).toHaveBeenCalledTimes(2)

    rerender({ channelId: undefined })
    expect(invoke).toHaveBeenCalledTimes(2)
  })
})
