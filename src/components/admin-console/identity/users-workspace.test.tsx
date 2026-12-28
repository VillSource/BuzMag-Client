// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { UsersWorkspace } from "./users-workspace"

const mockUseUsers = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-identity-roles", () => ({
  useAllIdentityRolesQuery: () => ({ roles: [] }),
}))
vi.mock("@/hooks/use-identity-users", () => ({
  useIdentityUsersQuery: (params: unknown) => mockUseUsers(params),
  useIdentityUserDetailQueries: () => ({
    roles: [],
    groups: [],
    isLoadingRoles: false,
    isRolesError: false,
    refetchRoles: vi.fn(),
    isLoadingGroups: false,
    isGroupsError: false,
    refetchGroups: vi.fn(),
  }),
  useIdentityUserMutations: () => ({
    isRegistering: false,
    isTogglingStatus: false,
    isConfirmingEmail: false,
    isAssigningRoles: false,
    isDeletingUser: false,
    registerUser: vi.fn(),
    toggleUserStatus: vi.fn(),
    confirmUserEmail: vi.fn(),
    assignUserRoles: vi.fn(),
    deleteUser: vi.fn(),
  }),
}))

beforeEach(() => {
  mockUseUsers.mockReturnValue({
    isLoading: false,
    isError: false,
    paged: {
      items: [
        {
          id: "u1",
          firstName: "Alice",
          lastName: "Smith",
          fullName: "Alice Smith",
          userName: "alice",
          email: "alice@example.com",
          phoneNumber: null,
          isActive: true,
          emailConfirmed: true,
          twoFactorEnabled: false,
          imageUrl: null,
          initials: "AS",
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

describe("UsersWorkspace", () => {
  it("renders users header, rows, and opens Create user modal", async () => {
    const user = userEvent.setup()
    render(<UsersWorkspace />)

    expect(screen.getByRole("heading", { name: "Users" })).toBeInTheDocument()
    expect(screen.getByText("Alice Smith")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Add user" }))
    expect(screen.getByRole("heading", { name: "Create user" })).toBeInTheDocument()
  })
})
