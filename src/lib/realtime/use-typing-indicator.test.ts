// @vitest-environment jsdom
import * as React from "react"
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { APP_HUB_EVENTS, APP_HUB_METHODS } from "@/lib/realtime/app-hub-events"
import { RealtimeContext, type RealtimeContextValue } from "@/lib/realtime/realtime-context"
import {
  typingIndicatorStore,
  useAllTypingByChannel,
  useChannelTyping,
  useTypingRealtimeListener,
} from "@/lib/realtime/use-typing-indicator"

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

describe("typing indicator hooks (black-box)", () => {
  afterEach(() => {
    cleanup()
    typingIndicatorStore.clearUserTyping("ch-hk", "u-other")
    typingIndicatorStore.clearUserTyping("ch-hk", "u-me")
    vi.useRealTimers()
  })

  it("useTypingRealtimeListener marks other users typing, ignores self, and clears on message created", () => {
    const handlers = new Map<string, (...args: unknown[]) => void>()
    const on = vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      handlers.set(event, cb)
      return vi.fn()
    })
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) =>
      React.createElement(RealtimeContext.Provider, { value: makeRealtimeValue({ on }) }, children)

    renderHook(() => useTypingRealtimeListener("u-me"), { wrapper })

    act(() => {
      handlers.get(APP_HUB_EVENTS.ChatTypingStarted)?.({
        channelId: "ch-hk",
        userId: "u-me",
      })
    })
    expect(typingIndicatorStore.getSnapshot()["ch-hk"]).toBeUndefined()

    act(() => {
      handlers.get(APP_HUB_EVENTS.ChatTypingStarted)?.({
        channelId: "ch-hk",
        userId: "u-other",
      })
    })
    expect(typingIndicatorStore.getSnapshot()["ch-hk"]).toEqual(["u-other"])

    act(() => {
      handlers.get(APP_HUB_EVENTS.ChatMessageCreated)?.({
        channelId: "ch-hk",
        authorUserId: "u-other",
      })
    })
    expect(typingIndicatorStore.getSnapshot()["ch-hk"]).toBeUndefined()
  })

  it("useAllTypingByChannel subscribes to live store updates", () => {
    const { result } = renderHook(() => useAllTypingByChannel())
    expect(result.current["ch-hk"]).toBeUndefined()

    act(() => {
      typingIndicatorStore.markTyping("ch-hk", "u-other")
    })
    expect(result.current["ch-hk"]).toEqual(["u-other"])
  })

  it("useChannelTyping returns channel users and notifyTyping invokes Typing method", () => {
    const invoke = vi.fn().mockResolvedValue(undefined)
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) =>
      React.createElement(
        RealtimeContext.Provider,
        { value: makeRealtimeValue({ invoke }) },
        children
      )

    const { result, rerender } = renderHook(({ channelId }) => useChannelTyping(channelId), {
      wrapper,
      initialProps: { channelId: undefined as string | undefined },
    })

    expect(result.current.typingUserIds).toEqual([])
    act(() => {
      result.current.notifyTyping()
    })
    expect(invoke).not.toHaveBeenCalled()

    rerender({ channelId: "ch-hk" })
    act(() => {
      typingIndicatorStore.markTyping("ch-hk", "u-other")
    })
    expect(result.current.typingUserIds).toEqual(["u-other"])

    act(() => {
      result.current.notifyTyping()
    })
    expect(invoke).toHaveBeenCalledWith(APP_HUB_METHODS.Typing, "ch-hk")
  })
})
