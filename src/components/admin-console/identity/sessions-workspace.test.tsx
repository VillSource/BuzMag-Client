// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SessionsWorkspace } from "./sessions-workspace"

const mockUseSessions = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-identity-sessions", () => ({
  useTenantSessionsQuery: (params: unknown) => mockUseSessions(params),
  useUserSessionsDetailQuery: () => ({
    sessions: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useIdentitySessionMutations: () => ({
    isRevokingSession: false,
    isRevokingAll: false,
    revokeSession: vi.fn(),
    revokeAllUserSessions: vi.fn(),
  }),
}))

beforeEach(() => {
  mockUseSessions.mockReturnValue({
    isLoading: false,
    isError: false,
    isFetching: false,
    paged: {
      items: [
        {
          id: "s1",
          userId: "u1",
          userName: "Alice",
          userEmail: "a@example.com",
          deviceType: "Desktop",
          deviceSummary: "Chrome",
          browserLabel: "Chrome",
          osLabel: "Windows",
          ipAddress: "127.0.0.1",
          isActive: true,
          isCurrentSession: true,
          createdAt: "2026-01-01T00:00:00Z",
          lastActivityAt: "2026-01-01T01:00:00Z",
          expiresAt: "2026-01-02T00:00:00Z",
        },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("SessionsWorkspace", () => {
  it("renders active sessions header and session rows", () => {
    render(<SessionsWorkspace />)
    expect(screen.getByRole("heading", { name: "Active Sessions" })).toBeInTheDocument()
    expect(screen.getByText("Alice")).toBeInTheDocument()
  })

  it("shows empty state when no sessions match", () => {
    mockUseSessions.mockReturnValue({
      isLoading: false,
      isError: false,
      isFetching: false,
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 0,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
      refetch: vi.fn(),
    })
    render(<SessionsWorkspace />)
    expect(screen.getByText("No sessions found")).toBeInTheDocument()
  })
})
