// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UserSessionDto } from "@/api/generated/types/UserSessionDto"
import { ProfileSessionsSection } from "@/components/profile/profile-sessions-section"

afterEach(() => {
  cleanup()
})

describe("ProfileSessionsSection", () => {
  it("renders loading skeletons without empty message while loading", () => {
    const { container } = render(
      <ProfileSessionsSection
        sessions={[]}
        isLoading
        isRevokingSession={false}
        isRevokingAll={false}
        onRevokeSession={vi.fn()}
        onRequestRevokeAll={vi.fn()}
      />
    )

    expect(screen.getByRole("heading", { name: "Web sessions" })).toBeInTheDocument()
    expect(screen.queryByText("No active sessions returned by the server.")).not.toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
  })

  it("renders empty state and hides revoke-all button when no sessions exist", () => {
    render(
      <ProfileSessionsSection
        sessions={[]}
        isLoading={false}
        isRevokingSession={false}
        isRevokingAll={false}
        onRevokeSession={vi.fn()}
        onRequestRevokeAll={vi.fn()}
      />
    )

    expect(screen.getByText("No active sessions returned by the server.")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Revoke other sessions" })).not.toBeInTheDocument()
  })

  it("formats session titles with fallbacks and distinguishes current vs other sessions", async () => {
    const user = userEvent.setup()
    const onRevokeSession = vi.fn()
    const onRequestRevokeAll = vi.fn()
    const sessions: UserSessionDto[] = [
      {
        id: "s-current",
        browser: "Chrome",
        browserVersion: "120",
        operatingSystem: "Windows",
        osVersion: "11",
        ipAddress: ["192", "0", "2", "1"].join("."),
        lastActivityAt: "2026-01-10T12:00:00Z",
        isCurrentSession: true,
      },
      {
        id: "s-other",
        browser: "Safari",
        ipAddress: null,
        lastActivityAt: null,
        isCurrentSession: false,
      },
      {
        id: null,
        operatingSystem: "Linux",
        isCurrentSession: false,
      },
      {
        id: "s-fallback",
        deviceType: "Tablet",
        isCurrentSession: false,
      },
      {
        id: "s-blank",
        isCurrentSession: false,
      },
    ]

    render(
      <ProfileSessionsSection
        sessions={sessions}
        isLoading={false}
        isRevokingSession={false}
        isRevokingAll={false}
        onRevokeSession={onRevokeSession}
        onRequestRevokeAll={onRequestRevokeAll}
      />
    )

    expect(screen.getByText("Chrome 120 on Windows 11")).toBeInTheDocument()
    expect(screen.getByText("Your current session")).toBeInTheDocument()
    expect(screen.getByText("Safari")).toBeInTheDocument()
    expect(screen.getByText("Linux")).toBeInTheDocument()
    expect(screen.getByText("Tablet")).toBeInTheDocument()
    expect(screen.getByText("Active session")).toBeInTheDocument()
    expect(screen.getAllByText(/Unknown IP/).length).toBeGreaterThan(0)

    const revokeButtons = screen.getAllByRole("button", { name: "Revoke" })
    expect(revokeButtons).toHaveLength(3)

    await user.click(revokeButtons[0])
    expect(onRevokeSession).toHaveBeenCalledWith("s-other")

    await user.click(screen.getByRole("button", { name: "Revoke other sessions" }))
    expect(onRequestRevokeAll).toHaveBeenCalledTimes(1)
  })

  it("hides revoke-all button when only the current session is present", () => {
    render(
      <ProfileSessionsSection
        sessions={[
          {
            id: "s-only",
            browser: "Firefox",
            isCurrentSession: true,
          },
        ]}
        isLoading={false}
        isRevokingSession={false}
        isRevokingAll={false}
        onRevokeSession={vi.fn()}
        onRequestRevokeAll={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: "Revoke other sessions" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Revoke" })).not.toBeInTheDocument()
  })

  it("disables revoke buttons while revoking actions are in progress", () => {
    render(
      <ProfileSessionsSection
        sessions={[
          { id: "s-1", isCurrentSession: false },
          { id: "s-2", isCurrentSession: true },
        ]}
        isLoading={false}
        isRevokingSession
        isRevokingAll
        onRevokeSession={vi.fn()}
        onRequestRevokeAll={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Revoke" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Revoke other sessions" })).toBeDisabled()
  })
})
