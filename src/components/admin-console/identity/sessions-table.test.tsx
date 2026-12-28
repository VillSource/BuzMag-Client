// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentitySession } from "@/lib/identity/session-api-parsers"
import { SessionsTable } from "./sessions-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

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

describe("SessionsTable", () => {
  it("renders desktop table and selects session on row click", async () => {
    const user = userEvent.setup()
    const onSelectSession = vi.fn()

    render(
      <SessionsTable
        sessions={[session]}
        onSelectSession={onSelectSession}
        onRevokeSession={vi.fn()}
        onRevokeAllForUser={vi.fn()}
      />
    )

    expect(screen.getByText("Current")).toBeInTheDocument()
    await user.click(screen.getByText("Alice"))
    expect(onSelectSession).toHaveBeenCalledWith(session)
  })

  it("renders mobile list when on mobile viewport", () => {
    mockUseIsMobile.mockReturnValue(true)
    render(
      <SessionsTable
        sessions={[session]}
        onSelectSession={vi.fn()}
        onRevokeSession={vi.fn()}
        onRevokeAllForUser={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Session actions for Alice" })).toBeInTheDocument()
  })
})
