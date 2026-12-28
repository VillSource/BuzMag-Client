// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AuthContext, type AuthContextValue } from "@/lib/auth/auth-context"

const navigateMock = vi.fn()
const useMatchMock = vi.fn()
const usePresenceRealtimeListenerMock = vi.fn()
const useTypingRealtimeListenerMock = vi.fn()
const useNotificationsRealtimeListenerMock = vi.fn()
const useChatRealtimeSyncMock = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useMatch: (...args: unknown[]) => useMatchMock(...args),
  useNavigate: () => navigateMock,
}))

vi.mock("@/lib/realtime", () => ({
  usePresenceRealtimeListener: () => usePresenceRealtimeListenerMock(),
  useTypingRealtimeListener: (...args: unknown[]) => useTypingRealtimeListenerMock(...args),
}))

vi.mock("@/hooks/use-notifications-queries", () => ({
  useNotificationsRealtimeListener: () => useNotificationsRealtimeListenerMock(),
}))

vi.mock("@/hooks/use-chat-realtime-sync", () => ({
  useChatRealtimeSync: (...args: unknown[]) => useChatRealtimeSyncMock(...args),
}))

import { AppRealtimeBridge } from "@/components/realtime/app-realtime-bridge"

function createAuthValue(userId?: string): AuthContextValue {
  return {
    status: "authenticated",
    user: null,
    userProfile: userId
      ? {
          id: userId,
          displayName: "Test User",
          email: "test@example.com",
          avatarUrl: "",
        }
      : null,
    isAuthenticated: Boolean(userId),
    isLoading: false,
    error: null,
    accessToken: "token",
    signIn: vi.fn().mockResolvedValue(undefined),
    signOut: vi.fn().mockResolvedValue(undefined),
    refreshToken: vi.fn().mockResolvedValue(null),
  }
}

const AUTH_WITH_USER = createAuthValue("user-99")
const AUTH_WITHOUT_USER = createAuthValue(undefined)

beforeEach(() => {
  navigateMock.mockClear()
  useMatchMock.mockReset()
  usePresenceRealtimeListenerMock.mockClear()
  useTypingRealtimeListenerMock.mockClear()
  useNotificationsRealtimeListenerMock.mockClear()
  useChatRealtimeSyncMock.mockClear()
})

afterEach(() => {
  cleanup()
})

describe("AppRealtimeBridge", () => {
  it("renders null and registers all realtime listeners with active channel", () => {
    useMatchMock.mockReturnValue({
      params: { conversationId: "channel-42" },
    })

    const { container } = render(
      <AuthContext.Provider value={AUTH_WITH_USER}>
        <AppRealtimeBridge />
      </AuthContext.Provider>
    )

    expect(container).toBeEmptyDOMElement()
    expect(usePresenceRealtimeListenerMock).toHaveBeenCalledTimes(1)
    expect(useTypingRealtimeListenerMock).toHaveBeenCalledWith("user-99")
    expect(useNotificationsRealtimeListenerMock).toHaveBeenCalledTimes(1)
    expect(useChatRealtimeSyncMock).toHaveBeenCalledWith(
      expect.objectContaining({
        currentUserId: "user-99",
        activeChannelId: "channel-42",
      })
    )
  })

  it("navigates back to /chat when removed from active channel", () => {
    useMatchMock.mockReturnValue({
      params: { conversationId: "channel-42" },
    })

    render(
      <AuthContext.Provider value={AUTH_WITH_USER}>
        <AppRealtimeBridge />
      </AuthContext.Provider>
    )

    const callArg = useChatRealtimeSyncMock.mock.calls[0]?.[0] as {
      onRemovedFromActiveChannel: () => void
    }
    callArg.onRemovedFromActiveChannel()

    expect(navigateMock).toHaveBeenCalledTimes(1)
    expect(navigateMock).toHaveBeenCalledWith({ to: "/chat" })
  })

  it("handles missing user profile and non-chat routes gracefully", () => {
    useMatchMock.mockReturnValue(undefined)

    render(
      <AuthContext.Provider value={AUTH_WITHOUT_USER}>
        <AppRealtimeBridge />
      </AuthContext.Provider>
    )

    expect(useTypingRealtimeListenerMock).toHaveBeenCalledWith("")
    expect(useChatRealtimeSyncMock).toHaveBeenCalledWith(
      expect.objectContaining({
        currentUserId: "",
        activeChannelId: undefined,
      })
    )
  })
})
