import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "oidc-client-ts"
import {
  clearAutoRedirectAttempts,
  consumePendingReturnTo,
  extractReturnToFromUser,
  formatAuthError,
  getAuthCallbackError,
  getCurrentReturnTo,
  hasAuthCallbackParams,
  isSafeReturnTo,
  mapOidcUserToProfile,
  recordAutoRedirectAttempt,
  sanitizeReturnTo,
  savePendingReturnTo,
  stripAuthCallbackParams,
} from "@/lib/auth/oidc-helpers"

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
    clear: () => {
      store.clear()
    },
  }
}

function makeUser(profile: Record<string, unknown>, state?: unknown): User {
  return {
    profile,
    state,
  } as unknown as User
}

describe("oidc-helpers (black-box)", () => {
  let sessionStorage: ReturnType<typeof createMemoryStorage>

  beforeEach(() => {
    sessionStorage = createMemoryStorage()
    vi.stubGlobal("window", {
      location: {
        origin: "https://app.example.com",
        pathname: "/chat/general",
        search: "?tab=1&code=abc&state=xyz",
        hash: "#latest",
      },
      sessionStorage,
    })
  })

  describe("hasAuthCallbackParams & getAuthCallbackError", () => {
    it("detects error or code+state callback params", () => {
      expect(hasAuthCallbackParams("?code=abc&state=123")).toBe(true)
      expect(hasAuthCallbackParams("?error=access_denied")).toBe(true)
      expect(hasAuthCallbackParams("?code=abc")).toBe(false)
      expect(hasAuthCallbackParams("?state=123")).toBe(false)
      expect(hasAuthCallbackParams("")).toBe(false)
    })

    it("formats error with optional description", () => {
      expect(getAuthCallbackError("?error=access_denied&error_description=User+cancelled")).toBe(
        "access_denied: User cancelled"
      )
      expect(getAuthCallbackError("?error=login_required")).toBe("login_required")
      expect(getAuthCallbackError("?code=abc&state=123")).toBeNull()
    })
  })

  describe("redirect loop protection", () => {
    it("allows up to 2 attempts in 15s window, blocks the 3rd, and resets after window or clear", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-01T00:00:00Z"))

      expect(recordAutoRedirectAttempt()).toBe(true)
      expect(recordAutoRedirectAttempt()).toBe(true)
      expect(recordAutoRedirectAttempt()).toBe(false)

      // Advance past 15s window
      vi.advanceTimersByTime(15_001)
      expect(recordAutoRedirectAttempt()).toBe(true)

      clearAutoRedirectAttempts()
      expect(recordAutoRedirectAttempt()).toBe(true)
      expect(recordAutoRedirectAttempt()).toBe(true)
      expect(recordAutoRedirectAttempt()).toBe(false)
    })

    it("fails open when sessionStorage throws or contains corrupted JSON", () => {
      sessionStorage.setItem("buzmag.oidc.redirectAttempts", "{not-json")
      expect(recordAutoRedirectAttempt()).toBe(true)

      vi.stubGlobal("window", {
        location: { origin: "https://app.example.com" },
        sessionStorage: {
          getItem: () => {
            throw new Error("blocked")
          },
          setItem: () => {
            throw new Error("blocked")
          },
          removeItem: () => {
            throw new Error("blocked")
          },
        },
      })
      expect(recordAutoRedirectAttempt()).toBe(true)
      expect(() => clearAutoRedirectAttempts()).not.toThrow()
    })
  })

  describe("URL sanitization and returnTo persistence", () => {
    it("strips OIDC callback parameters while preserving app query and hash", () => {
      expect(
        stripAuthCallbackParams(
          "/approvals?tab=open&code=c1&state=s1&session_state=ss&iss=i&error=e&error_description=d&error_uri=u#top"
        )
      ).toBe("/approvals?tab=open#top")
      expect(stripAuthCallbackParams("/chat?code=1&state=2")).toBe("/chat")
    })

    it("validates safe internal returnTo paths and rejects external/protocol-relative values", () => {
      expect(isSafeReturnTo("/files/123")).toBe(true)
      expect(isSafeReturnTo("  /chat  ")).toBe(true)
      expect(isSafeReturnTo("//evil.com")).toBe(false)
      expect(isSafeReturnTo("https://evil.com")).toBe(false)
      expect(isSafeReturnTo("relative/path")).toBe(false)
      expect(isSafeReturnTo(null)).toBe(false)
      expect(isSafeReturnTo(123)).toBe(false)
    })

    it("sanitizes unsafe returnTo to / and strips callback params from safe ones", () => {
      expect(sanitizeReturnTo("//evil.com")).toBe("/")
      expect(sanitizeReturnTo("https://evil.com")).toBe("/")
      expect(sanitizeReturnTo("/chat?code=1&state=2&room=a")).toBe("/chat?room=a")
    })

    it("reads current returnTo from window location without OIDC callback params", () => {
      expect(getCurrentReturnTo()).toBe("/chat/general?tab=1#latest")
    })

    it("saves, consumes once, and extracts returnTo prioritizing user.state over sessionStorage", () => {
      savePendingReturnTo("/files?view=grid")
      expect(consumePendingReturnTo()).toBe("/files?view=grid")
      expect(consumePendingReturnTo()).toBeNull()

      savePendingReturnTo("/stored")
      expect(extractReturnToFromUser(makeUser({ sub: "1" }, { returnTo: "/from-state" }))).toBe(
        "/from-state"
      )
      // Storage was consumed even when state won
      expect(consumePendingReturnTo()).toBeNull()

      savePendingReturnTo("/fallback")
      expect(extractReturnToFromUser(makeUser({ sub: "1" }, { returnTo: "//evil.com" }))).toBe(
        "/fallback"
      )
      expect(extractReturnToFromUser(null)).toBe("/")
    })
  })

  describe("mapOidcUserToProfile", () => {
    it("maps full OIDC claims including role array and avatar", () => {
      const profile = mapOidcUserToProfile(
        makeUser({
          sub: "u-1",
          name: "Jane Doe",
          email: "jane@example.com",
          roles: ["Admin", "  ", "Editor"],
          picture: "https://cdn.example/jane.png",
        })
      )
      expect(profile).toEqual({
        id: "u-1",
        name: "Jane Doe",
        email: "jane@example.com",
        initials: "JD",
        role: "Admin, Editor",
        avatarUrl: "https://cdn.example/jane.png",
      })
    })

    it("falls back to given_name+family_name, preferred_username, sub, and defaults", () => {
      expect(
        mapOidcUserToProfile(
          makeUser({
            sub: "u-2",
            given_name: "Ada",
            family_name: "Lovelace",
            preferred_username: "adal",
            role: "Owner",
          })
        )
      ).toEqual({
        id: "u-2",
        name: "Ada Lovelace",
        email: "adal",
        initials: "AL",
        role: "Owner",
        avatarUrl: undefined,
      })

      expect(mapOidcUserToProfile(makeUser({ sub: "single" }))).toEqual({
        id: "single",
        name: "single",
        email: "single",
        initials: "SI",
        role: "Authenticated User",
        avatarUrl: undefined,
      })
    })
  })

  describe("formatAuthError", () => {
    it("formats Error messages and non-empty strings, falling back otherwise", () => {
      expect(formatAuthError(new Error("Token rejected"))).toBe("Token rejected")
      expect(formatAuthError(new Error("   "))).toBe(
        "Unable to complete authentication with the identity provider."
      )
      expect(formatAuthError("Network down")).toBe("Network down")
      expect(formatAuthError("   ")).toBe(
        "Unable to complete authentication with the identity provider."
      )
      expect(formatAuthError(null)).toBe(
        "Unable to complete authentication with the identity provider."
      )
    })
  })

  describe("defect audit (black-box)", () => {
    it("rejects backslash-prefixed and control-character open-redirect returnTo values", () => {
      expect(isSafeReturnTo("/\\evil.com")).toBe(false)
      expect(sanitizeReturnTo("/\\evil.com")).toBe("/")
      expect(isSafeReturnTo("/\t/evil.com")).toBe(false)
    })

    it("ignores future timestamps in redirectAttempts so clock skew cannot lock users out", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-01T00:00:00Z"))
      const future = Date.now() + 60_000
      sessionStorage.setItem("buzmag.oidc.redirectAttempts", JSON.stringify([future, future]))
      expect(recordAutoRedirectAttempt()).toBe(true)
    })

    it("treats whitespace-only OIDC error query params as no error", () => {
      expect(getAuthCallbackError("?error=%20%20")).toBeNull()
    })

    it("does not expose whitespace-only sub as user id, name, or email", () => {
      const profile = mapOidcUserToProfile(makeUser({ sub: "   " }))
      expect(profile.id.trim().length).toBeGreaterThan(0)
      expect(profile.name.trim().length).toBeGreaterThan(0)
      expect(profile.email.trim().length).toBeGreaterThan(0)
    })
  })
})
