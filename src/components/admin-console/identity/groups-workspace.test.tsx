// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GroupsWorkspace } from "./groups-workspace"

const mockUseGroups = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-identity-groups", () => ({
  useIdentityGroupsQuery: (search: string) => mockUseGroups(search),
  useIdentityGroupDetail: () => ({
    group: null,
    members: [],
    isLoadingMembers: false,
    isMembersError: false,
    refetchMembers: vi.fn(),
  }),
  useIdentityGroupMutations: () => ({
    isSavingGroup: false,
    isDeletingGroup: false,
    isAddingMembers: false,
    isRemovingMember: false,
    createGroup: vi.fn(),
    updateGroup: vi.fn(),
    deleteGroup: vi.fn(),
    addUsersToGroup: vi.fn(),
    removeUserFromGroup: vi.fn(),
  }),
}))
vi.mock("@/hooks/use-identity-roles", () => ({
  useAllIdentityRolesQuery: () => ({ roles: [] }),
}))

beforeEach(() => {
  mockUseGroups.mockReturnValue({
    isLoading: false,
    isError: false,
    groups: [
      {
        id: "g1",
        name: "Ops",
        description: null,
        isDefault: false,
        isSystemGroup: false,
        roleIds: [],
        roleNames: [],
        memberCount: 2,
      },
    ],
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("GroupsWorkspace", () => {
  it("renders groups header and opens Create group modal", async () => {
    const user = userEvent.setup()
    render(<GroupsWorkspace />)

    expect(screen.getByRole("heading", { name: "Groups" })).toBeInTheDocument()
    await user.click(screen.getAllByRole("button", { name: "New group" })[0])
    expect(screen.getByRole("heading", { name: "Create group" })).toBeInTheDocument()
  })

  it("shows empty state when no groups exist", () => {
    mockUseGroups.mockReturnValue({
      isLoading: false,
      isError: false,
      groups: [],
      refetch: vi.fn(),
    })
    render(<GroupsWorkspace />)
    expect(screen.getByText("No groups found")).toBeInTheDocument()
  })
})
