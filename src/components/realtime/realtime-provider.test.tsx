// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RealtimeProvider } from "@/components/realtime/realtime-provider"
import { AuthContext, type AuthContextValue } from "@/lib/auth/auth-context"
import { type RealtimeHubClient, type RealtimeSnapshot, useRealtime } from "@/lib/realtime"

function createAuthValue(isAuthenticated: boolean): AuthContextValue {
  return {
    status: isAuthenticated ? "authenticated" : "loading",
    user: null,
    userProfile: null,
    isAuthenticated,
    isLoading: !isAuthenticated,
    error: null,
    accessToken: isAuthenticated ? "token" : null,
    signIn: vi.fn().mockResolvedValue(undefined),
    signOut: vi.fn().mockResolvedValue(undefined),
    refreshToken: vi.fn().mockResolvedValue(null),
  }
}

function createFakeClient(initial: RealtimeSnapshot) {
  let snapshot = initial
  const listeners = new Set<() => void>()

  const client = {
    hubUrl: "https://api.example.com/hubs/app",
    subscribeState: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => snapshot,
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    reconnect: vi.fn().mockResolvedValue(undefined),
    on: vi.fn(() => vi.fn()),
    invoke: vi.fn().mockResolvedValue(undefined),
    send: vi.fn().mockResolvedValue(undefined),
  } as unknown as RealtimeHubClient

  const setSnapshot = (next: RealtimeSnapshot) => {
    snapshot = next
    for (const listener of listeners) {
      listener()
    }
  }

  return { client, setSnapshot }
}

function RealtimeStatusView() {
  const ctx = useRealtime()
  return (
    <div>
      <span data-testid="rt-status">{ctx.status}</span>
      <span data-testid="rt-connected">{String(ctx.isConnected)}</span>
      <span data-testid="rt-reconnecting">{String(ctx.isReconnecting)}</span>
      <span data-testid="rt-conn-id">{ctx.connectionId ?? "none"}</span>
      <span data-testid="rt-error">{ctx.error ?? "none"}</span>
      <span data-testid="rt-url">{ctx.hubUrl}</span>
    </div>
  )
}

const AUTHENTICATED_VALUE = createAuthValue(true)
const UNAUTHENTICATED_VALUE = createAuthValue(false)

afterEach(() => {
  cleanup()
})

describe("RealtimeProvider", () => {
  it("starts client when authenticated and enabled, and stops on unmount", () => {
    const { client } = createFakeClient({
      status: "connected",
      connectionId: "conn-123",
      error: null,
    })

    const { unmount } = render(
      <AuthContext.Provider value={AUTHENTICATED_VALUE}>
        <RealtimeProvider client={client} enabled>
          <RealtimeStatusView />
        </RealtimeProvider>
      </AuthContext.Provider>
    )

    expect(client.start).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId("rt-status")).toHaveTextContent("connected")
    expect(screen.getByTestId("rt-connected")).toHaveTextContent("true")
    expect(screen.getByTestId("rt-reconnecting")).toHaveTextContent("false")
    expect(screen.getByTestId("rt-conn-id")).toHaveTextContent("conn-123")
    expect(screen.getByTestId("rt-url")).toHaveTextContent("https://api.example.com/hubs/app")

    unmount()
    expect(client.stop).toHaveBeenCalledTimes(1)
  })

  it("stops client and does not start when unauthenticated", () => {
    const { client } = createFakeClient({
      status: "disconnected",
      connectionId: null,
      error: null,
    })

    render(
      <AuthContext.Provider value={UNAUTHENTICATED_VALUE}>
        <RealtimeProvider client={client} enabled>
          <RealtimeStatusView />
        </RealtimeProvider>
      </AuthContext.Provider>
    )

    expect(client.start).not.toHaveBeenCalled()
    expect(client.stop).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId("rt-status")).toHaveTextContent("disconnected")
    expect(screen.getByTestId("rt-connected")).toHaveTextContent("false")
  })

  it("stops client and does not start when disabled even if authenticated", () => {
    const { client } = createFakeClient({
      status: "disconnected",
      connectionId: null,
      error: null,
    })

    render(
      <AuthContext.Provider value={AUTHENTICATED_VALUE}>
        <RealtimeProvider client={client} enabled={false}>
          <RealtimeStatusView />
        </RealtimeProvider>
      </AuthContext.Provider>
    )

    expect(client.start).not.toHaveBeenCalled()
    expect(client.stop).toHaveBeenCalledTimes(1)
  })

  it("updates context reactively across connected, reconnecting, and error snapshots", () => {
    const { client, setSnapshot } = createFakeClient({
      status: "connected",
      connectionId: "conn-1",
      error: null,
    })

    render(
      <AuthContext.Provider value={AUTHENTICATED_VALUE}>
        <RealtimeProvider client={client}>
          <RealtimeStatusView />
        </RealtimeProvider>
      </AuthContext.Provider>
    )

    act(() => {
      setSnapshot({
        status: "reconnecting",
        connectionId: "conn-1",
        error: "Network hiccup",
      })
    })

    expect(screen.getByTestId("rt-status")).toHaveTextContent("reconnecting")
    expect(screen.getByTestId("rt-connected")).toHaveTextContent("false")
    expect(screen.getByTestId("rt-reconnecting")).toHaveTextContent("true")
    expect(screen.getByTestId("rt-error")).toHaveTextContent("Network hiccup")

    act(() => {
      setSnapshot({
        status: "disconnected",
        connectionId: null,
        error: "Fatal error",
      })
    })

    expect(screen.getByTestId("rt-status")).toHaveTextContent("disconnected")
    expect(screen.getByTestId("rt-reconnecting")).toHaveTextContent("false")
    expect(screen.getByTestId("rt-conn-id")).toHaveTextContent("none")
    expect(screen.getByTestId("rt-error")).toHaveTextContent("Fatal error")
  })
})
