// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AuthGate } from "@/components/auth/auth-gate"
import { AuthContext, type AuthContextValue } from "@/lib/auth/auth-context"
import { createQueryWrapper } from "@/test/utils"

function createAuthValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: "authenticated",
    user: null,
    userProfile: null,
    isAuthenticated: true,
    isLoading: false,
    error: null,
    accessToken: "token",
    signIn: vi.fn().mockResolvedValue(undefined),
    signOut: vi.fn().mockResolvedValue(undefined),
    refreshToken: vi.fn().mockResolvedValue(null),
    ...overrides,
  }
}

function renderGate(authValue: AuthContextValue) {
  const Wrapper = createQueryWrapper()
  return render(
    <Wrapper>
      <AuthContext.Provider value={authValue}>
        <AuthGate>
          <div data-testid="protected-content">Workspace Ready</div>
        </AuthGate>
      </AuthContext.Provider>
    </Wrapper>
  )
}

afterEach(() => {
  cleanup()
})

describe("AuthGate", () => {
  it("renders protected children when authenticated", () => {
    renderGate(createAuthValue({ status: "authenticated", isAuthenticated: true }))

    expect(screen.getByTestId("protected-content")).toHaveTextContent("Workspace Ready")
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("renders splash screen with verifying status when loading", () => {
    renderGate(
      createAuthValue({
        status: "loading",
        isAuthenticated: false,
        isLoading: true,
      })
    )

    expect(screen.getAllByRole("status")[0]).toHaveAttribute("aria-busy", "true")
    expect(screen.getByText("Verifying session...")).toBeInTheDocument()
    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument()
  })

  it("renders splash screen with redirecting status when redirecting", () => {
    renderGate(
      createAuthValue({
        status: "redirecting",
        isAuthenticated: false,
        isLoading: true,
      })
    )

    expect(screen.getAllByRole("status")[0]).toHaveAttribute("aria-busy", "true")
    expect(screen.getByText("Redirecting to sign in...")).toBeInTheDocument()
    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument()
  })

  it("renders error card with provided error message and retries signIn with returnTo", async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue(undefined)
    window.history.replaceState({}, "", "/projects?tab=active")

    renderGate(
      createAuthValue({
        status: "error",
        isAuthenticated: false,
        error: "Session expired on identity provider.",
        signIn,
      })
    )

    expect(screen.getByText("Authentication failed")).toBeInTheDocument()
    expect(screen.getByText("Session expired on identity provider.")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Try signing in again" }))
    expect(signIn).toHaveBeenCalledTimes(1)
    expect(signIn).toHaveBeenCalledWith({
      returnTo: expect.stringContaining("/projects?tab=active"),
    })
  })

  it("renders default fallback error message when error is null", () => {
    renderGate(
      createAuthValue({
        status: "error",
        isAuthenticated: false,
        error: null,
      })
    )

    expect(
      screen.getByText("Unable to sign in with the identity provider. Please try again.")
    ).toBeInTheDocument()
  })

  it("renders default fallback error message when error is an empty string", () => {
    renderGate(
      createAuthValue({
        status: "error",
        isAuthenticated: false,
        error: "",
      })
    )

    expect(
      screen.getByText("Unable to sign in with the identity provider. Please try again.")
    ).toBeInTheDocument()
  })
})
