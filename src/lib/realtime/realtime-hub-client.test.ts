import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => {
  const buildHubConnection = vi.fn()
  return { buildHubConnection }
})

vi.mock("@microsoft/signalr", () => ({
  HubConnectionState: {
    Disconnected: "Disconnected",
    Connecting: "Connecting",
    Connected: "Connected",
    Disconnecting: "Disconnecting",
    Reconnecting: "Reconnecting",
  },
  LogLevel: { Information: 1, Warning: 3 },
}))

vi.mock("@/lib/auth", () => ({
  getAccessToken: vi.fn().mockResolvedValue("default-token"),
}))

vi.mock("@/lib/realtime/realtime-config", () => ({
  buildHubConnection: mocks.buildHubConnection,
  createRealtimeRetryPolicy: () => ({ nextRetryDelayInMilliseconds: () => 0 }),
  formatRealtimeError: (err: unknown) =>
    err instanceof Error ? err.message : String(err ?? "failed"),
  getStartRetryDelayMs: () => 1_000,
  realtimeConfig: {
    hubUrl: "https://api.example.com/hub",
    logLevel: 3,
  },
}))

import { RealtimeHubClient } from "@/lib/realtime/realtime-hub-client"

function createFakeConnection() {
  const handlers = new Map<string, Set<(...args: unknown[]) => void>>()
  let onReconnectingCb: ((err?: Error) => void) | undefined
  let onReconnectedCb: ((id?: string) => void) | undefined
  let onCloseCb: ((err?: Error) => void) | undefined

  const conn = {
    state: "Disconnected",
    connectionId: null as string | null,
    start: vi.fn(async () => {
      conn.state = "Connected"
      conn.connectionId = "conn-1"
    }),
    stop: vi.fn(async () => {
      conn.state = "Disconnected"
      conn.connectionId = null
    }),
    invoke: vi.fn().mockResolvedValue("ok"),
    send: vi.fn().mockResolvedValue(undefined),
    on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      const set = handlers.get(event) ?? new Set()
      set.add(cb)
      handlers.set(event, set)
    }),
    off: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      handlers.get(event)?.delete(cb)
    }),
    onreconnecting: vi.fn((cb: (err?: Error) => void) => {
      onReconnectingCb = cb
    }),
    onreconnected: vi.fn((cb: (id?: string) => void) => {
      onReconnectedCb = cb
    }),
    onclose: vi.fn((cb: (err?: Error) => void) => {
      onCloseCb = cb
    }),
    triggerReconnecting: (err?: Error) => onReconnectingCb?.(err),
    triggerReconnected: (id?: string) => onReconnectedCb?.(id),
    triggerClose: (err?: Error) => onCloseCb?.(err),
    handlers,
  }
  return conn
}

describe("RealtimeHubClient (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("connects, binds queued listeners, invokes/sends when connected, and resets on stop", async () => {
    const conn = createFakeConnection()
    mocks.buildHubConnection.mockReturnValue(conn)

    const client = new RealtimeHubClient({
      accessTokenFactory: async () => "token-123",
    })
    const listener = vi.fn()
    const unsub = client.on("ChatMessageCreated", listener)

    await expect(client.invoke("JoinChannel", "c1")).rejects.toThrow(/Cannot call hub method/)
    await client.start()

    expect(client.getSnapshot()).toEqual({
      status: "connected",
      connectionId: "conn-1",
      error: null,
    })
    expect(conn.on).toHaveBeenCalledWith("ChatMessageCreated", listener)
    expect(await client.invoke("Ping", 1)).toBe("ok")
    await client.send("Typing", "c1")
    expect(conn.invoke).toHaveBeenCalledWith("Ping", 1)
    expect(conn.send).toHaveBeenCalledWith("Typing", "c1")

    unsub()
    expect(conn.off).toHaveBeenCalledWith("ChatMessageCreated", listener)

    await client.stop()
    expect(conn.stop).toHaveBeenCalledTimes(1)
    expect(client.getSnapshot().status).toBe("disconnected")
  })

  it("stays disconnected when accessTokenFactory returns null", async () => {
    const conn = createFakeConnection()
    mocks.buildHubConnection.mockReturnValue(conn)
    const client = new RealtimeHubClient({ accessTokenFactory: async () => null })

    await client.start()
    expect(conn.start).not.toHaveBeenCalled()
    expect(client.getSnapshot().status).toBe("disconnected")
  })

  it("transitions to reconnecting on start failure and retries via timer", async () => {
    vi.useFakeTimers()
    const conn = createFakeConnection()
    conn.start.mockRejectedValueOnce(new Error("down")).mockImplementationOnce(async () => {
      conn.state = "Connected"
      conn.connectionId = "conn-2"
    })
    mocks.buildHubConnection.mockReturnValue(conn)

    const client = new RealtimeHubClient({ accessTokenFactory: async () => "tok" })
    await client.start()
    expect(client.getSnapshot()).toEqual({
      status: "reconnecting",
      connectionId: null,
      error: "down",
    })

    await vi.advanceTimersByTimeAsync(1_000)
    expect(client.getSnapshot()).toEqual({
      status: "connected",
      connectionId: "conn-2",
      error: null,
    })
    await client.stop()
  })

  it("handles lifecycle callbacks: reconnecting, reconnected, and close", async () => {
    const conn = createFakeConnection()
    mocks.buildHubConnection.mockReturnValue(conn)
    const client = new RealtimeHubClient({ accessTokenFactory: async () => "tok" })

    await client.start()
    conn.triggerReconnecting(new Error("blip"))
    expect(client.getSnapshot()).toEqual({
      status: "reconnecting",
      connectionId: null,
      error: "blip",
    })

    conn.triggerReconnected("conn-9")
    expect(client.getSnapshot()).toEqual({
      status: "connected",
      connectionId: "conn-9",
      error: null,
    })

    await client.stop()
    conn.triggerClose()
    expect(client.getSnapshot().status).toBe("disconnected")
  })
})
