// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"
import { GroupMembersPanel } from "./group-members-panel"

const mockUseDetail = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-identity-groups", () => ({
  useIdentityGroupDetail: (id: string) => mockUseDetail(id),
}))
vi.mock("@/components/admin-console/identity/group-add-members-tab", () => ({
  GroupAddMembersTab: () => <div data-testid="add-members-tab" />,
}))

const group: IdentityGroup = {
  id: "g1",
  name: "Ops",
  description: "Operations",
  isDefault: true,
  isSystemGroup: false,
  roleIds: ["r1"],
  roleNames: ["Admin"],
  memberCount: 1,
}

beforeEach(() => {
  mockUseDetail.mockReturnValue({
    group,
    members: [
      {
        userId: "u1",
        fullName: "Alice",
        email: "a@example.com",
        userName: "alice",
        initials: "AL",
      },
    ],
    isLoadingMembers: false,
    isMembersError: false,
    refetchMembers: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("GroupMembersPanel", () => {
  it("renders members, triggers remove, and switches to Add members tab", async () => {
    const user = userEvent.setup()
    const onRemoveMember = vi.fn().mockResolvedValue(undefined)

    render(
      <GroupMembersPanel
        group={group}
        isAddingMembers={false}
        isRemovingMember={false}
        onOpenChange={vi.fn()}
        onEditGroup={vi.fn()}
        onAddMembers={vi.fn()}
        onRemoveMember={onRemoveMember}
      />
    )

    expect(screen.getByText("Alice")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Remove Alice" }))
    expect(onRemoveMember).toHaveBeenCalledWith("g1", "u1")

    await user.click(screen.getByRole("tab", { name: "Add members" }))
    expect(screen.getByTestId("add-members-tab")).toBeInTheDocument()
  })
})
