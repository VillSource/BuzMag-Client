// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import type { User } from "oidc-client-ts"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useOidcSession } from "@/lib/auth/use-oidc-session"

const mocks = vi.hoisted(() => ({
  clearAutoRedirectAttempts: vi.fn(),
  formatAuthError: vi.fn((err: unknown) => (err instanceof Error ? err.message : "Auth failed")),
  getCurrentReturnTo: vi.fn(() => "/dashboard"),
  mapOidcUserToProfile: vi.fn((user: User) => ({
    id: "u-1",
    email: user.profile.email ?? "user@example.com",
    name: "Test User",
  })),
  subscribeOidcSessionEvents: vi.fn(),
  bootstrapOidcSession: vi.fn(),
  performOidcSignOut: vi.fn(),
  runSilentRefreshOnce: vi.fn(),
  startSignInRedirectOnce: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-helpers", () => ({
  clearAutoRedirectAttempts: mocks.clearAutoRedirectAttempts,
  formatAuthError: mocks.formatAuthError,
  getCurrentReturnTo: mocks.getCurrentReturnTo,
  mapOidcUserToProfile: mocks.mapOidcUserToProfile,
}))

vi.mock("@/lib/auth/oidc-session-events", () => ({
  subscribeOidcSessionEvents: mocks.subscribeOidcSessionEvents,
}))

vi.mock("@/lib/auth/oidc-session-runner", () => ({
  bootstrapOidcSession: mocks.bootstrapOidcSession,
  performOidcSignOut: mocks.performOidcSignOut,
  runSilentRefreshOnce: mocks.runSilentRefreshOnce,
  startSignInRedirectOnce: mocks.startSignInRedirectOnce,
}))

function makeUser(overrides: Partial<User> = {}): User {
  return {
    access_token: "access-token-1",
    expired: false,
    profile: { sub: "u-1", email: "user@example.com" },
    ...overrides,
  } as unknown as User
}

describe("useOidcSession (black-box)", () => {
  let unsubscribeEvents: ReturnType<typeof vi.fn>
  let capturedHandlers: {
    onUserLoaded: (u: User) => void
    onUserUnloaded: () => void
    onRequireSignIn: () => void
    onRemoteSignOut: () => void
  } | null

  beforeEach(() => {
    vi.clearAllMocks()
    unsubscribeEvents = vi.fn()
    capturedHandlers = null
    mocks.subscribeOidcSessionEvents.mockImplementation((handlers) => {
      capturedHandlers = handlers
      return unsubscribeEvents
    })
    mocks.bootstrapOidcSession.mockResolvedValue({ kind: "silent_iframe" })
    mocks.startSignInRedirectOnce.mockResolvedValue(undefined)
    mocks.performOidcSignOut.mockResolvedValue(undefined)
    mocks.runSilentRefreshOnce.mockResolvedValue(null)
  })

  afterEach(() => {
    cleanup()
  })

  it("authenticates on bootstrap success and maps user profile", async () => {
    const user = makeUser()
    mocks.bootstrapOidcSession.mockResolvedValue({ kind: "authenticated", user })

    const { result } = renderHook(() => useOidcSession({}))
    expect(result.current.status).toBe("loading")
    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(result.current.status).toBe("authenticated")
    })

    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.accessToken).toBe("access-token-1")
    expect(result.current.userProfile).toMatchObject({ id: "u-1" })
    expect(mocks.clearAutoRedirectAttempts).toHaveBeenCalledTimes(1)
  })

  it("marks isAuthenticated false when user is expired", async () => {
    const expiredUser = makeUser({ expired: true })
    mocks.bootstrapOidcSession.mockResolvedValue({ kind: "authenticated", user: expiredUser })

    const { result } = renderHook(() => useOidcSession({}))
    await waitFor(() => {
      expect(result.current.status).toBe("authenticated")
    })

    expect(result.current.isAuthenticated).toBe(false)
  })

  it("sets error state on bootstrap error outcome", async () => {
    mocks.bootstrapOidcSession.mockResolvedValue({ kind: "error", error: "Invalid callback" })

    const { result } = renderHook(() => useOidcSession({}))
    await waitFor(() => {
      expect(result.current.status).toBe("error")
    })

    expect(result.current.error).toBe("Invalid callback")
    expect(result.current.user).toBeNull()
  })

  it("triggers automatic sign-in redirect when bootstrap requests sign-in", async () => {
    mocks.bootstrapOidcSession.mockResolvedValue({ kind: "needs_login" })

    const { result } = renderHook(() => useOidcSession({}))
    await waitFor(() => {
      expect(mocks.startSignInRedirectOnce).toHaveBeenCalledWith({
        returnTo: "/dashboard",
        automatic: true,
      })
    })
    expect(result.current.status).toBe("redirecting")
  })

  it("ignores late bootstrap resolution after unmount", async () => {
    let resolveBootstrap: ((v: { kind: string; user: User }) => void) | null = null
    mocks.bootstrapOidcSession.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveBootstrap = resolve
        })
    )

    const { unmount } = renderHook(() => useOidcSession({}))
    unmount()

    expect(unsubscribeEvents).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolveBootstrap?.({ kind: "authenticated", user: makeUser() })
      await Promise.resolve()
    })
    expect(mocks.clearAutoRedirectAttempts).not.toHaveBeenCalled()
  })

  it("signIn passes automatic: false and handles redirect errors", async () => {
    mocks.startSignInRedirectOnce.mockRejectedValueOnce(new Error("Popup blocked"))

    const { result } = renderHook(() => useOidcSession({}))
    await act(async () => {
      await result.current.signIn({ returnTo: "/chat", prompt: "select_account" })
    })

    expect(mocks.startSignInRedirectOnce).toHaveBeenCalledWith({
      returnTo: "/chat",
      prompt: "select_account",
      automatic: false,
    })
    expect(result.current.status).toBe("error")
    expect(result.current.error).toBe("Popup blocked")
  })

  it("refreshToken updates authenticated user when refresh succeeds", async () => {
    const refreshed = makeUser({ access_token: "fresh-token" })
    mocks.runSilentRefreshOnce.mockResolvedValue(refreshed)

    const { result } = renderHook(() => useOidcSession({}))
    let returned: User | null = null
    await act(async () => {
      returned = await result.current.refreshToken()
    })

    expect(returned).toBe(refreshed)
    expect(result.current.accessToken).toBe("fresh-token")
    expect(result.current.status).toBe("authenticated")
  })

  it("signOut calls onSignedOut, clears user, and surfaces sign-out errors", async () => {
    const onSignedOut = vi.fn()
    mocks.performOidcSignOut.mockRejectedValueOnce(new Error("Sign-out failed"))

    const { result } = renderHook(() => useOidcSession({ onSignedOut }))
    await act(async () => {
      await result.current.signOut()
    })

    expect(onSignedOut).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe("error")
    expect(result.current.user).toBeNull()
    expect(result.current.error).toBe("Sign-out failed")
  })

  it("reacts to OIDC session events (loaded, unloaded, requireSignIn, remoteSignOut)", async () => {
    const { result } = renderHook(() => useOidcSession({}))
    expect(capturedHandlers).not.toBeNull()

    act(() => {
      capturedHandlers?.onUserLoaded(makeUser({ access_token: "evt-token" }))
    })
    expect(result.current.accessToken).toBe("evt-token")

    act(() => {
      capturedHandlers?.onUserUnloaded()
    })
    expect(result.current.user).toBeNull()

    act(() => {
      capturedHandlers?.onRequireSignIn()
    })
    expect(mocks.startSignInRedirectOnce).toHaveBeenCalledWith({
      returnTo: "/dashboard",
      automatic: true,
    })

    act(() => {
      capturedHandlers?.onRemoteSignOut()
    })
    expect(mocks.startSignInRedirectOnce).toHaveBeenCalledWith({
      returnTo: "/dashboard",
      prompt: "login",
      automatic: true,
    })
  })
})
