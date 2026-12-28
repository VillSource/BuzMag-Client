import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "oidc-client-ts"

const mocks = vi.hoisted(() => {
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>()
  const addListener = (event: string) =>
    vi.fn((cb: (...args: unknown[]) => void) => {
      const set = listeners.get(event) ?? new Set()
      set.add(cb)
      listeners.set(event, set)
      return () => {
        set.delete(cb)
      }
    })
  const emit = (event: string, ...args: unknown[]) => {
    for (const cb of listeners.get(event) ?? []) {
      cb(...args)
    }
  }
  const getUser = vi.fn<() => Promise<User | null>>()
  const removeUser = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  const isTokenNearExpiry = vi.fn<(user: User) => boolean>(() => false)
  const runSilentRefreshOnce = vi.fn<() => Promise<User | null>>().mockResolvedValue(null)

  return {
    listeners,
    emit,
    getUser,
    removeUser,
    isTokenNearExpiry,
    runSilentRefreshOnce,
    events: {
      addUserLoaded: addListener("userLoaded"),
      addUserUnloaded: addListener("userUnloaded"),
      addAccessTokenExpired: addListener("accessTokenExpired"),
      addSilentRenewError: addListener("silentRenewError"),
    },
  }
})

vi.mock("@/lib/auth/oidc-config", () => ({
  userManager: {
    getUser: mocks.getUser,
    removeUser: mocks.removeUser,
    events: mocks.events,
  },
}))

vi.mock("@/lib/auth/oidc-session-runner", () => ({
  isTokenNearExpiry: mocks.isTokenNearExpiry,
  runSilentRefreshOnce: mocks.runSilentRefreshOnce,
}))

import { subscribeOidcSessionEvents } from "@/lib/auth/oidc-session-events"

function createEventTarget() {
  const map = new Map<string, Set<(event: unknown) => void>>()
  return {
    addEventListener: vi.fn((type: string, cb: (event: unknown) => void) => {
      const set = map.get(type) ?? new Set()
      set.add(cb)
      map.set(type, set)
    }),
    removeEventListener: vi.fn((type: string, cb: (event: unknown) => void) => {
      map.get(type)?.delete(cb)
    }),
    dispatch: (type: string, event: unknown) => {
      for (const cb of map.get(type) ?? []) {
        cb(event)
      }
    },
  }
}

async function flushMicrotasks() {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe("subscribeOidcSessionEvents (black-box)", () => {
  let fakeDoc: ReturnType<typeof createEventTarget> & { visibilityState: string }
  let fakeWin: ReturnType<typeof createEventTarget>

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.listeners.clear()
    fakeDoc = { ...createEventTarget(), visibilityState: "visible" }
    fakeWin = createEventTarget()
    vi.stubGlobal("document", fakeDoc)
    vi.stubGlobal("window", fakeWin)
  })

  it("forwards userLoaded and userUnloaded events and cleans up all listeners on unsubscribe", () => {
    const handlers = {
      onUserLoaded: vi.fn(),
      onUserUnloaded: vi.fn(),
      onRequireSignIn: vi.fn(),
      onRemoteSignOut: vi.fn(),
    }
    const unsub = subscribeOidcSessionEvents(handlers)
    const user = { expired: false } as User

    mocks.emit("userLoaded", user)
    mocks.emit("userUnloaded")
    expect(handlers.onUserLoaded).toHaveBeenCalledWith(user)
    expect(handlers.onUserUnloaded).toHaveBeenCalledTimes(1)

    unsub()
    expect(fakeDoc.removeEventListener).toHaveBeenCalledWith(
      "visibilitychange",
      expect.any(Function)
    )
    expect(fakeWin.removeEventListener).toHaveBeenCalledWith("storage", expect.any(Function))

    mocks.emit("userLoaded", user)
    expect(handlers.onUserLoaded).toHaveBeenCalledTimes(1)
  })

  it("handles accessTokenExpired by silently refreshing first, then signing out if unavailable", async () => {
    const handlers = {
      onUserLoaded: vi.fn(),
      onUserUnloaded: vi.fn(),
      onRequireSignIn: vi.fn(),
      onRemoteSignOut: vi.fn(),
    }
    subscribeOidcSessionEvents(handlers)

    // Case 1: silent refresh succeeds with unexpired user
    mocks.runSilentRefreshOnce.mockResolvedValueOnce({ expired: false } as User)
    mocks.emit("accessTokenExpired")
    await flushMicrotasks()
    expect(mocks.removeUser).not.toHaveBeenCalled()
    expect(handlers.onRequireSignIn).not.toHaveBeenCalled()

    // Case 2: silent refresh fails
    mocks.runSilentRefreshOnce.mockResolvedValueOnce(null)
    mocks.emit("accessTokenExpired")
    await flushMicrotasks()
    expect(mocks.removeUser).toHaveBeenCalledTimes(1)
    expect(handlers.onRequireSignIn).toHaveBeenCalledTimes(1)
  })

  it("handles silentRenewError only when stored user is missing or expired", async () => {
    const handlers = {
      onUserLoaded: vi.fn(),
      onUserUnloaded: vi.fn(),
      onRequireSignIn: vi.fn(),
      onRemoteSignOut: vi.fn(),
    }
    subscribeOidcSessionEvents(handlers)

    mocks.getUser.mockResolvedValueOnce({ expired: false } as User)
    mocks.emit("silentRenewError")
    await flushMicrotasks()
    expect(handlers.onRequireSignIn).not.toHaveBeenCalled()

    mocks.getUser.mockResolvedValueOnce(null)
    mocks.emit("silentRenewError")
    await flushMicrotasks()
    expect(handlers.onRequireSignIn).toHaveBeenCalledTimes(1)
  })

  it("handles cross-tab storage events only for oidc.user: keys", async () => {
    const handlers = {
      onUserLoaded: vi.fn(),
      onUserUnloaded: vi.fn(),
      onRequireSignIn: vi.fn(),
      onRemoteSignOut: vi.fn(),
    }
    subscribeOidcSessionEvents(handlers)

    fakeWin.dispatch("storage", { key: "other.key" })
    await flushMicrotasks()
    expect(mocks.getUser).not.toHaveBeenCalled()

    const synced = { expired: false } as User
    mocks.getUser.mockResolvedValueOnce(synced)
    fakeWin.dispatch("storage", { key: "oidc.user:https://auth:client" })
    await flushMicrotasks()
    expect(handlers.onUserLoaded).toHaveBeenCalledWith(synced)

    mocks.getUser.mockResolvedValueOnce(null)
    fakeWin.dispatch("storage", { key: "oidc.user:https://auth:client" })
    await flushMicrotasks()
    expect(handlers.onRemoteSignOut).toHaveBeenCalledTimes(1)
  })

  it("refreshes near-expiry token with refresh_token when document becomes visible", async () => {
    subscribeOidcSessionEvents({
      onUserLoaded: vi.fn(),
      onUserUnloaded: vi.fn(),
      onRequireSignIn: vi.fn(),
      onRemoteSignOut: vi.fn(),
    })

    fakeDoc.visibilityState = "hidden"
    fakeDoc.dispatch("visibilitychange", {})
    await flushMicrotasks()
    expect(mocks.getUser).not.toHaveBeenCalled()

    fakeDoc.visibilityState = "visible"
    mocks.getUser.mockResolvedValueOnce({ expired: false, refresh_token: "rt" } as User)
    mocks.isTokenNearExpiry.mockReturnValueOnce(true)
    fakeDoc.dispatch("visibilitychange", {})
    await flushMicrotasks()
    expect(mocks.runSilentRefreshOnce).toHaveBeenCalledTimes(1)
  })
})
