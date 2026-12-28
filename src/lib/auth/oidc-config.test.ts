import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => {
  const getUser = vi.fn()
  const signinSilent = vi.fn()
  const userManagerCtor = vi.fn()
  const webStorageCtor = vi.fn()

  class FakeUserManager {
    public readonly settings: unknown
    public readonly getUser = getUser
    public readonly signinSilent = signinSilent
    constructor(settings: unknown) {
      this.settings = settings
      userManagerCtor(settings)
    }
  }

  class FakeWebStorageStateStore {
    public readonly options: unknown
    constructor(options: unknown) {
      this.options = options
      webStorageCtor(options)
    }
  }

  return {
    getUser,
    signinSilent,
    userManagerCtor,
    webStorageCtor,
    FakeUserManager,
    FakeWebStorageStateStore,
  }
})

vi.mock("oidc-client-ts", () => ({
  UserManager: mocks.FakeUserManager,
  WebStorageStateStore: mocks.FakeWebStorageStateStore,
}))

function stubWindow(origin = "https://app.example.com") {
  vi.stubGlobal("window", {
    location: { origin },
    localStorage: { name: "local" },
    sessionStorage: { name: "session" },
  })
}

describe("oidc-config (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    stubWindow()
  })

  it("creates userManager settings with defaults derived from window origin", async () => {
    const mod = await import("@/lib/auth/oidc-config")
    const settings = mod.createUserManagerSettings()

    expect(settings.authority).toBe(mod.oidcConfig.authority)
    expect(settings.client_id).toBe(mod.oidcConfig.clientId)
    expect(settings.redirect_uri).toBe(mod.oidcConfig.redirectUri)
    expect(settings.post_logout_redirect_uri).toBe(mod.oidcConfig.postLogoutRedirectUri)
    expect(settings.response_type).toBe("code")
    expect(settings.automaticSilentRenew).toBe(true)
    expect(settings.loadUserInfo).toBe(true)
    expect(settings.filterProtocolClaims).toBe(true)
    expect(settings.monitorSession).toBe(false)
    expect(mocks.webStorageCtor).toHaveBeenCalledWith({ store: window.localStorage })
    expect(mocks.webStorageCtor).toHaveBeenCalledWith({ store: window.sessionStorage })
  })

  it("getAccessToken returns null when no user exists", async () => {
    mocks.getUser.mockResolvedValueOnce(null)
    const { getAccessToken } = await import("@/lib/auth/oidc-config")
    expect(await getAccessToken()).toBeNull()
  })

  it("getAccessToken returns access_token immediately when not near expiry", async () => {
    mocks.getUser.mockResolvedValueOnce({
      expired: false,
      expires_in: 600,
      access_token: "fresh-token",
    })
    const { getAccessToken } = await import("@/lib/auth/oidc-config")
    expect(await getAccessToken()).toBe("fresh-token")
    expect(mocks.signinSilent).not.toHaveBeenCalled()
  })

  it("getAccessToken handles near-expiry user without refresh_token", async () => {
    const { getAccessToken } = await import("@/lib/auth/oidc-config")

    mocks.getUser.mockResolvedValueOnce({
      expired: false,
      expires_in: 10,
      access_token: "still-valid-token",
    })
    expect(await getAccessToken()).toBe("still-valid-token")

    mocks.getUser.mockResolvedValueOnce({
      expired: true,
      expires_in: 0,
      access_token: "expired-token",
    })
    expect(await getAccessToken()).toBeNull()
    expect(mocks.signinSilent).not.toHaveBeenCalled()
  })

  it("getAccessToken deduplicates concurrent silent refreshes and falls back on error", async () => {
    let resolveSilent!: (value: { access_token: string } | null) => void
    mocks.signinSilent.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSilent = resolve
        })
    )
    mocks.getUser.mockResolvedValue({
      expired: false,
      expires_in: 5,
      access_token: "old-token",
      refresh_token: "rt-1",
    })

    const { getAccessToken } = await import("@/lib/auth/oidc-config")
    const p1 = getAccessToken()
    const p2 = getAccessToken()
    // Let microtasks for getUser settle before resolving signinSilent
    await Promise.resolve()
    resolveSilent({ access_token: "refreshed-token" })

    const [t1, t2] = await Promise.all([p1, p2])
    expect(t1).toBe("refreshed-token")
    expect(t2).toBe("refreshed-token")
    expect(mocks.signinSilent).toHaveBeenCalledTimes(1)

    // When refresh rejects: unexpired returns old token, expired returns null
    mocks.signinSilent.mockRejectedValueOnce(new Error("network"))
    expect(await getAccessToken()).toBe("old-token")

    mocks.getUser.mockResolvedValueOnce({
      expired: true,
      expires_in: 0,
      access_token: "expired-token",
      refresh_token: "rt-1",
    })
    mocks.signinSilent.mockRejectedValueOnce(new Error("network"))
    expect(await getAccessToken()).toBeNull()
  })
})
