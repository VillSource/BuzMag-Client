// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"

const { useAuthMock, listUsersMock, usePresenceSnapshotMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  listUsersMock: vi.fn(),
  usePresenceSnapshotMock: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({ useAuth: useAuthMock }))
vi.mock("@/api/generated/clients/identity/listUsers", () => ({
  listUsers: () => ({ unwrap: listUsersMock }),
}))
vi.mock("@/lib/realtime", () => ({
  usePresenceSnapshot: usePresenceSnapshotMock,
}))

import { useTenantUsersDirectory } from "@/hooks/use-chat-users"

describe("useTenantUsersDirectory", () => {
  beforeEach(() => {
    listUsersMock.mockReset()
    usePresenceSnapshotMock.mockReset().mockReturnValue({ u1: true, me: true })
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      userProfile: { id: "me", name: "Me User", email: "me@example.com", initials: "MU" },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("loads users, sorts by name, injects current user profile, and resolves fallback summaries", async () => {
    listUsersMock.mockResolvedValue([
      { id: "u2", firstName: "Zara", lastName: "Zee", email: "z@example.com" },
      { id: "u1", firstName: "Ada", lastName: "Lovelace", email: "a@example.com" },
      { id: "   " },
    ])

    const { result } = renderHook(() => useTenantUsersDirectory(["extra-1"]), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => {
      expect(result.current.users).toHaveLength(3)
    })

    expect(result.current.users.map((u) => u.name)).toEqual(["Ada Lovelace", "Me User", "Zara Zee"])
    expect(result.current.getUserSummary("u1").online).toBe(true)
    expect(result.current.getUserSummary("1234567890abcdef").name).toBe("User 12345678")
    expect(result.current.getUserSummary("x", "Guest User").name).toBe("Guest User")
  })

  it("disables directory query when unauthenticated", () => {
    useAuthMock.mockReturnValue({ isAuthenticated: false, userProfile: null })
    const { result } = renderHook(() => useTenantUsersDirectory(), {
      wrapper: createQueryWrapper(),
    })

    expect(result.current.currentUserId).toBe("")
    expect(listUsersMock).not.toHaveBeenCalled()
  })
})
