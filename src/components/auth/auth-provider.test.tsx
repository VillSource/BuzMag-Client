// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AuthContextValue } from "@/lib/auth/auth-context"
import { useAuth } from "@/lib/auth/auth-context"

const mockSession: AuthContextValue = {
  status: "authenticated",
  user: null,
  userProfile: null,
  isAuthenticated: true,
  isLoading: false,
  error: null,
  accessToken: "mock-access-token",
  signIn: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
  refreshToken: vi.fn().mockResolvedValue(null),
}

const useOidcSessionMock = vi.fn(() => mockSession)

vi.mock("@/lib/auth/use-oidc-session", () => ({
  useOidcSession: (...args: unknown[]) => useOidcSessionMock(...args),
}))

import { AuthProvider } from "@/components/auth/auth-provider"

function AuthConsumer() {
  const { status, isAuthenticated, accessToken } = useAuth()
  return (
    <div>
      <span data-testid="auth-status">{status}</span>
      <span data-testid="auth-authenticated">{String(isAuthenticated)}</span>
      <span data-testid="auth-token">{accessToken ?? "none"}</span>
    </div>
  )
}

afterEach(() => {
  cleanup()
  useOidcSessionMock.mockClear()
})

describe("AuthProvider", () => {
  it("provides the OIDC session returned by useOidcSession to descendants", () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    )

    expect(screen.getByTestId("auth-status")).toHaveTextContent("authenticated")
    expect(screen.getByTestId("auth-authenticated")).toHaveTextContent("true")
    expect(screen.getByTestId("auth-token")).toHaveTextContent("mock-access-token")
  })

  it("forwards onCallbackNavigate and onSignedOut callbacks to useOidcSession", () => {
    const onCallbackNavigate = vi.fn()
    const onSignedOut = vi.fn()

    render(
      <AuthProvider onCallbackNavigate={onCallbackNavigate} onSignedOut={onSignedOut}>
        <AuthConsumer />
      </AuthProvider>
    )

    expect(useOidcSessionMock).toHaveBeenCalledTimes(1)
    expect(useOidcSessionMock).toHaveBeenCalledWith({
      onCallbackNavigate,
      onSignedOut,
    })
  })
})
