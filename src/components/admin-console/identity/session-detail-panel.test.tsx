// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentitySession } from "@/lib/identity/session-api-parsers"
import { SessionDetailPanel } from "./session-detail-panel"

const mockUseUserSessions = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-identity-sessions", () => ({
  useUserSessionsDetailQuery: (userId: string | null) => mockUseUserSessions(userId),
}))

const session: IdentitySession = {
  id: "s1",
  userId: "u1",
  userName: "Alice",
  userEmail: "alice@example.com",
  deviceType: "Desktop",
  deviceSummary: "Chrome on Windows",
  browserLabel: "Chrome",
  osLabel: "Windows",
  ipAddress: "127.0.0.1",
  isActive: true,
  isCurrentSession: true,
  createdAt: "2026-01-01T00:00:00Z",
  lastActivityAt: "2026-01-01T01:00:00Z",
  expiresAt: "2026-01-02T00:00:00Z",
}

beforeEach(() => {
  mockUseUserSessions.mockReturnValue({
    sessions: [session],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("SessionDetailPanel", () => {
  it("renders session metadata and invokes revoke actions", async () => {
    const user = userEvent.setup()
    const onRevokeSession = vi.fn()
    const onRevokeAllForUser = vi.fn()

    render(
      <SessionDetailPanel
        session={session}
        isRevoking={false}
        onOpenChange={vi.fn()}
        onRevokeSession={onRevokeSession}
        onRevokeAllForUser={onRevokeAllForUser}
      />
    )

    expect(screen.getByText("Current session")).toBeInTheDocument()
    expect(screen.getByText("Chrome")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Revoke session" }))
    expect(onRevokeSession).toHaveBeenCalledWith(session)

    await user.click(screen.getByRole("button", { name: "Revoke all user sessions" }))
    expect(onRevokeAllForUser).toHaveBeenCalledWith(session)
  })
})
