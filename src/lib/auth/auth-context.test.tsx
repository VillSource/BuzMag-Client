// @vitest-environment jsdom
import * as React from "react"
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AuthContext, useAuth, type AuthContextValue } from "@/lib/auth/auth-context"

describe("auth-context (black-box)", () => {
  afterEach(() => {
    cleanup()
  })

  it("throws a clear error when useAuth is called outside AuthProvider", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      expect(() => renderHook(() => useAuth())).toThrow("useAuth must be used within AuthProvider")
    } finally {
      consoleErrorSpy.mockRestore()
    }
  })

  it("returns the provided AuthContextValue inside AuthContext.Provider", () => {
    const value: AuthContextValue = {
      status: "authenticated",
      user: null,
      userProfile: null,
      isAuthenticated: true,
      isLoading: false,
      error: null,
      accessToken: "token-123",
      signIn: vi.fn().mockResolvedValue(undefined),
      signOut: vi.fn().mockResolvedValue(undefined),
      refreshToken: vi.fn().mockResolvedValue(null),
    }

    const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
      const ctx = React.useMemo(() => value, [])
      return <AuthContext.Provider value={ctx}>{children}</AuthContext.Provider>
    }

    const { result } = renderHook(() => useAuth(), { wrapper: Wrapper })
    expect(result.current).toBe(value)
    expect(result.current.accessToken).toBe("token-123")
    expect(result.current.isAuthenticated).toBe(true)
  })
})
