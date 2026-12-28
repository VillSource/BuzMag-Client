import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "oidc-client-ts"

const mocks = vi.hoisted(() => ({
  getUser: vi.fn<() => Promise<User | null>>(),
  removeUser: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  clearStaleState: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  signinRedirect: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  signinRedirectCallback: vi.fn<() => Promise<User>>(),
  signinSilent: vi.fn<() => Promise<User | null>>(),
  signinSilentCallback: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  signoutRedirect: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  getEndSessionEndpoint: vi.fn<() => Promise<string | undefined>>(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  oidcConfig: {
    expiringNotificationSeconds: 60,
  },
  userManager: {
    getUser: mocks.getUser,
    removeUser: mocks.removeUser,
    clearStaleState: mocks.clearStaleState,
    signinRedirect: mocks.signinRedirect,
    signinRedirectCallback: mocks.signinRedirectCallback,
    signinSilent: mocks.signinSilent,
    signinSilentCallback: mocks.signinSilentCallback,
    signoutRedirect: mocks.signoutRedirect,
    metadataService: {
      getEndSessionEndpoint: mocks.getEndSessionEndpoint,
    },
  },
}))

function createMemoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  }
}

function stubBrowser(options: { search?: string; pathname?: string; inIframe?: boolean } = {}) {
  const replaceState = vi.fn()
  const win = {
    location: {
      origin: "https://app.example.com",
      pathname: options.pathname ?? "/chat",
      search: options.search ?? "",
      hash: "",
    },
    history: { replaceState },
    sessionStorage: createMemoryStorage(),
    self: {} as unknown,
    top: {} as unknown,
  }
  if (!options.inIframe) {
    win.top = win.self
  }
  vi.stubGlobal("window", win)
  vi.stubGlobal("document", { title: "BuzMag" })
  return { replaceState, win }
}

describe("oidc-session-runner (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    stubBrowser()
  })

  it("isTokenNearExpiry evaluates expired flag and threshold boundary (60s)", async () => {
    const { isTokenNearExpiry } = await import("@/lib/auth/oidc-session-runner")
    expect(isTokenNearExpiry({ expired: true, expires_in: 500 } as User)).toBe(true)
    expect(isTokenNearExpiry({ expired: false, expires_in: 60 } as User)).toBe(true)
    expect(isTokenNearExpiry({ expired: false, expires_in: 61 } as User)).toBe(false)
    expect(isTokenNearExpiry({ expired: false, expires_in: undefined } as User)).toBe(false)
  })

  it("applyReturnUrl uses custom callback when provided or history.replaceState otherwise", async () => {
    const { replaceState } = stubBrowser()
    const { applyReturnUrl } = await import("@/lib/auth/oidc-session-runner")
    const onNav = vi.fn()

    applyReturnUrl("/files", onNav)
    expect(onNav).toHaveBeenCalledWith("/files")
    expect(replaceState).not.toHaveBeenCalled()

    applyReturnUrl("/approvals")
    expect(replaceState).toHaveBeenCalledWith({}, "BuzMag", "/approvals")
  })

  it("completeRedirectCallbackOnce caches identical search promise", async () => {
    const user = { expired: false, state: { returnTo: "/inbox" } } as unknown as User
    mocks.signinRedirectCallback.mockResolvedValue(user)

    const { completeRedirectCallbackOnce } = await import("@/lib/auth/oidc-session-runner")
    const p1 = completeRedirectCallbackOnce("?code=1&state=2")
    const p2 = completeRedirectCallbackOnce("?code=1&state=2")
    expect(p1).toBe(p2)
    expect(await p1).toEqual({ user, returnTo: "/inbox" })
    expect(mocks.signinRedirectCallback).toHaveBeenCalledTimes(1)
  })

  it("startSignInRedirectOnce detects automatic redirect loops and clears attempts on manual sign-in", async () => {
    const { startSignInRedirectOnce } = await import("@/lib/auth/oidc-session-runner")

    await startSignInRedirectOnce({ automatic: true, returnTo: "/a" })
    await startSignInRedirectOnce({ automatic: true, returnTo: "/a" })
    await expect(startSignInRedirectOnce({ automatic: true, returnTo: "/a" })).rejects.toThrow(
      /redirect loop/i
    )

    // Manual sign-in clears loop counter
    await startSignInRedirectOnce({ automatic: false, returnTo: "/b", prompt: "login" })
    expect(mocks.signinRedirect).toHaveBeenCalledTimes(3)
  })

  it("runSilentRefreshOnce coalesces concurrent calls and returns null on rejection", async () => {
    const user = { expired: false, access_token: "new" } as User
    let resolveFn!: (v: User | null) => void
    mocks.signinSilent.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFn = resolve
        })
    )

    const { runSilentRefreshOnce } = await import("@/lib/auth/oidc-session-runner")
    const p1 = runSilentRefreshOnce()
    const p2 = runSilentRefreshOnce()
    resolveFn(user)
    expect(await Promise.all([p1, p2])).toEqual([user, user])
    expect(mocks.signinSilent).toHaveBeenCalledTimes(1)

    mocks.signinSilent.mockRejectedValueOnce(new Error("silent failed"))
    expect(await runSilentRefreshOnce()).toBeNull()
  })

  it("bootstrapOidcSession handles silent iframe callbacks", async () => {
    stubBrowser({ inIframe: true, search: "?code=1&state=2" })
    const { bootstrapOidcSession } = await import("@/lib/auth/oidc-session-runner")
    expect(await bootstrapOidcSession()).toEqual({ kind: "silent_iframe" })
    expect(mocks.signinSilentCallback).toHaveBeenCalledTimes(1)
  })

  it("bootstrapOidcSession handles callback errors, successful callbacks, and callback exceptions", async () => {
    const onNav = vi.fn()
    stubBrowser({ search: "?error=access_denied&error_description=Nope" })
    const { bootstrapOidcSession } = await import("@/lib/auth/oidc-session-runner")
    expect(await bootstrapOidcSession(onNav)).toEqual({
      kind: "error",
      error: "access_denied: Nope",
    })
    expect(onNav).toHaveBeenCalledWith("/chat")

    vi.resetModules()
    stubBrowser({ search: "?code=abc&state=xyz" })
    const user = { expired: false, state: { returnTo: "/files" } } as unknown as User
    mocks.signinRedirectCallback.mockResolvedValueOnce(user)
    const mod2 = await import("@/lib/auth/oidc-session-runner")
    const onNav2 = vi.fn()
    expect(await mod2.bootstrapOidcSession(onNav2)).toEqual({ kind: "authenticated", user })
    expect(onNav2).toHaveBeenCalledWith("/files")

    vi.resetModules()
    stubBrowser({ search: "?code=bad&state=xyz" })
    mocks.signinRedirectCallback.mockRejectedValueOnce(new Error("Invalid state"))
    const mod3 = await import("@/lib/auth/oidc-session-runner")
    expect(await mod3.bootstrapOidcSession(vi.fn())).toEqual({
      kind: "error",
      error: "Invalid state",
    })
  })

  it("bootstrapOidcSession resolves stored session or signals redirect", async () => {
    const { bootstrapOidcSession } = await import("@/lib/auth/oidc-session-runner")

    mocks.getUser.mockResolvedValueOnce(null)
    expect(await bootstrapOidcSession()).toEqual({ kind: "redirect" })

    const active = { expired: false, expires_in: 300 } as User
    mocks.getUser.mockResolvedValueOnce(active)
    expect(await bootstrapOidcSession()).toEqual({ kind: "authenticated", user: active })

    // Expired with refresh token that succeeds
    const refreshed = { expired: false, expires_in: 300 } as User
    mocks.getUser.mockResolvedValueOnce({ expired: true, refresh_token: "rt" } as User)
    mocks.signinSilent.mockResolvedValueOnce(refreshed)
    expect(await bootstrapOidcSession()).toEqual({ kind: "authenticated", user: refreshed })

    // Expired without refresh token -> removes user and redirects
    mocks.getUser.mockResolvedValueOnce({ expired: true } as User)
    expect(await bootstrapOidcSession()).toEqual({ kind: "redirect" })
    expect(mocks.removeUser).toHaveBeenCalledTimes(1)
  })

  it("performOidcSignOut uses end_session endpoint when available or falls back to local clear + login redirect", async () => {
    const { performOidcSignOut } = await import("@/lib/auth/oidc-session-runner")

    mocks.getEndSessionEndpoint.mockResolvedValueOnce("https://auth.example/logout")
    await performOidcSignOut()
    expect(mocks.signoutRedirect).toHaveBeenCalledTimes(1)
    expect(mocks.removeUser).not.toHaveBeenCalled()

    mocks.getEndSessionEndpoint.mockRejectedValueOnce(new Error("no metadata"))
    await performOidcSignOut()
    expect(mocks.removeUser).toHaveBeenCalledTimes(1)
    expect(mocks.clearStaleState).toHaveBeenCalledTimes(1)
    expect(mocks.signinRedirect).toHaveBeenCalledTimes(1)
  })
})
