// @vitest-environment jsdom
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { APP_HUB_EVENTS } from "@/lib/realtime/app-hub-events"
import { RealtimeContext, type RealtimeContextValue } from "@/lib/realtime/realtime-context"

const useGetPresenceMock = vi.hoisted(() => vi.fn())

vi.mock("@/lib/auth", () => ({
  getAccessToken: vi.fn().mockResolvedValue(null),
}))

vi.mock("@/api/generated/hooks/villsourceBuzMagApi/useGetPresence", () => ({
  useGetPresence: useGetPresenceMock,
}))

import {
  presenceStore,
  usePresenceRealtimeListener,
  usePresenceSnapshot,
} from "@/lib/realtime/presence-store"

describe("presenceStore (black-box)", () => {
  it("updates presence snapshot immutably, skips no-ops, and notifies subscribers", () => {
    const listener = vi.fn()
    const unsub = presenceStore.subscribe(listener)
    const before = presenceStore.getSnapshot()

    presenceStore.setUserOnline("", true)
    expect(listener).not.toHaveBeenCalled()

    presenceStore.setUserOnline("u-pres-1", true)
    expect(presenceStore.getSnapshot()["u-pres-1"]).toBe(true)
    expect(presenceStore.getSnapshot()).not.toBe(before)
    expect(listener).toHaveBeenCalledTimes(1)

    // Duplicate state -> no emit
    presenceStore.setUserOnline("u-pres-1", true)
    expect(listener).toHaveBeenCalledTimes(1)

    // Batch merge updates only changed entries and ignores empty userIds
    presenceStore.mergeBatch([
      { userId: "", online: true },
      { userId: "u-pres-1", online: true },
      { userId: "u-pres-2", online: false },
    ])
    expect(presenceStore.getSnapshot()["u-pres-2"]).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)

    // Unchanging batch -> no emit
    presenceStore.mergeBatch([{ userId: "u-pres-2", online: false }])
    expect(listener).toHaveBeenCalledTimes(2)

    unsub()
    presenceStore.setUserOnline("u-pres-1", false)
    expect(listener).toHaveBeenCalledTimes(2)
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

describe("usePresenceRealtimeListener (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("updates presenceStore on PresenceChanged events and invalidates presence query on reconnect", () => {
    let presenceHandler: ((payload: unknown) => void) | undefined
    const on = vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      if (event === APP_HUB_EVENTS.PresenceChanged) {
        presenceHandler = cb as (payload: unknown) => void
      }
      return vi.fn()
    })

    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")
    let realtimeValue = makeRealtimeValue({ connectionId: "conn-1", on })

    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) =>
      React.createElement(
        QueryClientProvider,
        { client: queryClient },
        React.createElement(RealtimeContext.Provider, { value: realtimeValue }, children)
      )

    const { rerender } = renderHook(() => usePresenceRealtimeListener(), { wrapper })
    expect(invalidateSpy).not.toHaveBeenCalled()

    act(() => {
      presenceHandler?.({ userId: "u-live-1", online: true })
      presenceHandler?.({ userId: 123, online: true })
    })
    expect(presenceStore.getSnapshot()["u-live-1"]).toBe(true)

    realtimeValue = makeRealtimeValue({ connectionId: "conn-2", on })
    rerender()
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: [{ url: "/api/v1/realtime/presence" }],
    })
  })
})

describe("usePresenceSnapshot (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useGetPresenceMock.mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("deduplicates/sorts userIds, disables query when empty, parses responses, and merges batch", () => {
    const { rerender, result } = renderHook(({ userIds }) => usePresenceSnapshot(userIds), {
      initialProps: { userIds: ["", ""] as readonly string[] },
    })

    const emptyCall = useGetPresenceMock.mock.calls[0]
    expect(emptyCall?.[0]).toEqual({ query: { userIds: "" } })
    expect(emptyCall?.[1]?.query?.enabled).toBe(false)

    useGetPresenceMock.mockReturnValue({
      data: [{ userId: "u-snap-a", online: true }],
    })
    rerender({ userIds: ["u-snap-b", "u-snap-a", "u-snap-a", ""] })

    const lastCall = useGetPresenceMock.mock.calls.at(-1)
    expect(lastCall?.[0]).toEqual({ query: { userIds: "u-snap-a,u-snap-b" } })
    expect(lastCall?.[1]?.query?.enabled).toBe(true)

    const selectFn = lastCall?.[1]?.query?.select as (raw: unknown) => unknown
    expect(
      selectFn([{ userId: "u-1", online: true }, { userId: "bad", online: "nope" }, null])
    ).toEqual([{ userId: "u-1", online: true }])
    expect(selectFn({ data: [{ userId: "u-2", online: false }] })).toEqual([
      { userId: "u-2", online: false },
    ])
    expect(selectFn("invalid")).toEqual([])

    expect(result.current["u-snap-a"]).toBe(true)
  })
})
