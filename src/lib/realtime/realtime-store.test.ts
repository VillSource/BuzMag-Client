import { describe, expect, it, vi } from "vitest"
import type { HubConnection } from "@microsoft/signalr"
import { RealtimeSubscriptionStore } from "@/lib/realtime/realtime-store"
import { INITIAL_REALTIME_SNAPSHOT } from "@/lib/realtime/realtime-types"

function makeFakeConnection() {
  return {
    on: vi.fn(),
    off: vi.fn(),
  } as unknown as HubConnection & { on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> }
}

describe("RealtimeSubscriptionStore (black-box)", () => {
  it("skips duplicate snapshot updates and notifies subscribers on changes", () => {
    const store = new RealtimeSubscriptionStore()
    const listener = vi.fn()
    const unsub = store.subscribeState(listener)

    expect(store.getSnapshot()).toEqual(INITIAL_REALTIME_SNAPSHOT)
    store.updateSnapshot({ ...INITIAL_REALTIME_SNAPSHOT })
    expect(listener).not.toHaveBeenCalled()

    store.updateSnapshot({ status: "connected", connectionId: "c1", error: null })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith({
      status: "connected",
      connectionId: "c1",
      error: null,
    })

    unsub()
    store.updateSnapshot({ status: "disconnected", connectionId: null, error: null })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("registers, binds to new connections, and cleanly unsubscribes event handlers", () => {
    const store = new RealtimeSubscriptionStore()
    const conn = makeFakeConnection()
    const h1 = vi.fn()

    const dispose = store.addEventListener("Ping", h1, () => null)
    store.bindAllToConnection(conn)
    expect(conn.on).toHaveBeenCalledWith("Ping", h1)

    const h2 = vi.fn()
    const dispose2 = store.addEventListener("Pong", h2, () => conn)
    expect(conn.on).toHaveBeenCalledWith("Pong", h2)

    dispose()
    dispose2()
    expect(conn.off).toHaveBeenCalledWith("Pong", h2)
  })
})
