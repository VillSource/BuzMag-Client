// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { IdentitySession } from "@/lib/identity/session-api-parsers"
import { SessionsMobileList } from "./sessions-mobile-list"

afterEach(() => {
  cleanup()
})

const endedSession: IdentitySession = {
  id: "s-ended",
  userId: "u1",
  userName: "Bob",
  userEmail: "bob@example.com",
  deviceType: "Mobile",
  deviceSummary: "Safari on iOS",
  browserLabel: "Safari",
  osLabel: "iOS",
  ipAddress: "127.0.0.1",
  isActive: false,
  isCurrentSession: false,
  createdAt: "2026-01-01T00:00:00Z",
  lastActivityAt: "2026-01-01T01:00:00Z",
  expiresAt: "2026-01-02T00:00:00Z",
}

describe("SessionsMobileList", () => {
  it("hides Revoke this session for ended sessions and allows Revoke all for user", async () => {
    const user = userEvent.setup()
    const onRevokeAllForUser = vi.fn()

    render(
      <SessionsMobileList
        sessions={[endedSession]}
        onSelectSession={vi.fn()}
        onRevokeSession={vi.fn()}
        onRevokeAllForUser={onRevokeAllForUser}
      />
    )

    await user.click(screen.getByRole("button", { name: "Session actions for Bob" }))
    expect(screen.queryByRole("button", { name: "Revoke this session" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Revoke all sessions for user" }))
    expect(onRevokeAllForUser).toHaveBeenCalledWith(endedSession)
  })
})
