import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => {
  const build = vi.fn(() => ({ built: true }))
  const configureLogging = vi.fn()
  const withAutomaticReconnect = vi.fn()
  const withUrl = vi.fn()

  class FakeHubConnectionBuilder {
    withUrl(url: string, opts: { accessTokenFactory: () => Promise<string> }) {
      withUrl(url, opts)
      return this
    }
    withAutomaticReconnect(policy: unknown) {
      withAutomaticReconnect(policy)
      return this
    }
    configureLogging(level: unknown) {
      configureLogging(level)
      return this
    }
    build() {
      return build()
    }
  }

  return {
    build,
    configureLogging,
    withAutomaticReconnect,
    withUrl,
    FakeHubConnectionBuilder,
  }
})

vi.mock("@microsoft/signalr", () => ({
  HubConnectionBuilder: mocks.FakeHubConnectionBuilder,
  LogLevel: { Information: 1, Warning: 3 },
}))

vi.mock("@/api/client", () => ({
  API_BASE_URL: "https://api.example.com/",
  stripTrailingSlashes: (url: string) => {
    let out = url
    while (out.endsWith("/")) {
      out = out.slice(0, -1)
    }
    return out
  },
}))

import { LogLevel } from "@microsoft/signalr"
import {
  buildHubConnection,
  createRealtimeRetryPolicy,
  formatRealtimeError,
  getReconnectRetryDelayMs,
  getStartRetryDelayMs,
  resolveRealtimeHubUrl,
} from "@/lib/realtime/realtime-config"

describe("realtime-config (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("resolveRealtimeHubUrl handles absolute URLs, trailing slashes, and relative paths", () => {
    expect(resolveRealtimeHubUrl("https://api.example.com/", "https://hub.other/ws")).toBe(
      "https://hub.other/ws"
    )
    expect(resolveRealtimeHubUrl("https://api.example.com///", "hub/live")).toBe(
      "https://api.example.com/hub/live"
    )
    expect(resolveRealtimeHubUrl("https://api.example.com/", "/api/v1/realtime/hub")).toBe(
      "https://api.example.com/api/v1/realtime/hub"
    )
  })

  it("clamps reconnect and start retry backoff delays at array bounds", () => {
    expect(getReconnectRetryDelayMs(-1)).toBe(0)
    expect(getReconnectRetryDelayMs(0)).toBe(0)
    expect(getReconnectRetryDelayMs(1)).toBe(2_000)
    expect(getReconnectRetryDelayMs(99)).toBe(30_000)

    expect(getStartRetryDelayMs(-5)).toBe(2_000)
    expect(getStartRetryDelayMs(0)).toBe(2_000)
    expect(getStartRetryDelayMs(2)).toBe(10_000)
    expect(getStartRetryDelayMs(99)).toBe(30_000)
  })

  it("createRealtimeRetryPolicy delegates to reconnect backoff schedule", () => {
    const policy = createRealtimeRetryPolicy()
    expect(
      policy.nextRetryDelayInMilliseconds({
        previousRetryCount: 2,
        elapsedMilliseconds: 0,
        retryReason: new Error("drop"),
      })
    ).toBe(5_000)
  })

  it("formatRealtimeError handles Error, non-empty string, and fallback", () => {
    expect(formatRealtimeError(new Error("Dropped"))).toBe("Dropped")
    expect(formatRealtimeError("Timeout")).toBe("Timeout")
    expect(formatRealtimeError("")).toBe("Realtime hub connection failed.")
    expect(formatRealtimeError(null)).toBe("Realtime hub connection failed.")
  })

  it("buildHubConnection configures URL, null-safe token factory, retry policy, and logging", async () => {
    const policy = createRealtimeRetryPolicy()
    const conn = buildHubConnection({
      hubUrl: "https://api.example.com/hub",
      accessTokenFactory: async () => null,
      retryPolicy: policy,
      logLevel: LogLevel.Warning,
    })

    expect(conn).toEqual({ built: true })
    expect(mocks.withAutomaticReconnect).toHaveBeenCalledWith(policy)
    expect(mocks.configureLogging).toHaveBeenCalledWith(LogLevel.Warning)

    const opts = mocks.withUrl.mock.calls[0]?.[1] as { accessTokenFactory: () => Promise<string> }
    expect(await opts.accessTokenFactory()).toBe("")
  })
})
