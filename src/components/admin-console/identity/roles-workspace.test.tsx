// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RolesWorkspace } from "./roles-workspace"

const mockUseRoles = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-identity-roles", () => ({
  useIdentityRolesQuery: (params: unknown) => mockUseRoles(params),
  useRolePermissionsDetail: () => ({
    role: null,
    catalog: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useIdentityRoleMutations: () => ({
    isSavingRole: false,
    isDeletingRole: false,
    isUpdatingPermissions: false,
    saveRole: vi.fn(),
    deleteRole: vi.fn(),
    updateRolePermissions: vi.fn(),
  }),
}))

beforeEach(() => {
  mockUseRoles.mockReturnValue({
    isLoading: false,
    isError: false,
    paged: {
      items: [{ id: "r1", name: "Admin", description: "Full access", permissions: ["p1"] }],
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

describe("RolesWorkspace", () => {
  it("renders roles header and opens Create role modal", async () => {
    const user = userEvent.setup()
    render(<RolesWorkspace />)

    expect(screen.getByRole("heading", { name: "Roles" })).toBeInTheDocument()
    await user.click(screen.getAllByRole("button", { name: "New role" })[0])
    expect(screen.getByRole("heading", { name: "Create role" })).toBeInTheDocument()
  })

  it("shows empty state when roles list is empty", () => {
    mockUseRoles.mockReturnValue({
      isLoading: false,
      isError: false,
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
    render(<RolesWorkspace />)
    expect(screen.getByText("No roles found")).toBeInTheDocument()
  })
})
