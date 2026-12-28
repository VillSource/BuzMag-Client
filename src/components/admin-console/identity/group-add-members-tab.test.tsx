// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GroupAddMembersTab } from "./group-add-members-tab"

const mockUseUsers = vi.fn()

vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-identity-users", () => ({
  useIdentityUsersQuery: (params: unknown) => mockUseUsers(params),
}))

beforeEach(() => {
  mockUseUsers.mockReturnValue({
    isLoading: false,
    isError: false,
    paged: {
      items: [
        { id: "u1", fullName: "Alice", email: "a@example.com", userName: "alice", initials: "AL" },
        { id: "u2", fullName: "Bob", email: "b@example.com", userName: "bob", initials: "BO" },
      ],
    },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("GroupAddMembersTab", () => {
  it("excludes existing members, toggles selection, and submits selected userIds", async () => {
    const user = userEvent.setup()
    const onAddMembers = vi.fn().mockResolvedValue(undefined)

    render(
      <GroupAddMembersTab
        groupId="g1"
        existingMemberIds={new Set(["u1"])}
        isAdding={false}
        onAddMembers={onAddMembers}
      />
    )

    expect(screen.queryByText("Alice")).not.toBeInTheDocument()
    expect(screen.getByText("Bob")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Add members" })).toBeDisabled()

    await user.click(screen.getByText("Bob"))
    expect(screen.getByText("1 selected")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add members" }))

    expect(onAddMembers).toHaveBeenCalledWith("g1", ["u2"])
  })

  it("shows error state and retries on failure", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUseUsers.mockReturnValue({ isLoading: false, isError: true, paged: { items: [] }, refetch })

    render(
      <GroupAddMembersTab
        groupId="g1"
        existingMemberIds={new Set()}
        isAdding={false}
        onAddMembers={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
