// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatChannelMembersSection } from "@/components/chat/chat-channel-members-section"
import type { ChatUserSummary, NormalizedChannelMember } from "@/lib/chat/chat-types"

const removeMutate = vi.fn()

vi.mock("@/hooks/use-chat-mutations", () => ({
  useRemoveChatMemberMutation: (onSuccess?: () => void) => ({
    isPending: false,
    mutate: (payload: unknown, options?: { onSettled?: () => void }) => {
      removeMutate(payload)
      onSuccess?.()
      options?.onSettled?.()
    },
  }),
}))

vi.mock("@/components/chat/chat-channel-invite-box", () => ({
  ChannelMemberInviteBox: () => <div data-testid="invite-box">Invite Box</div>,
}))

const members: NormalizedChannelMember[] = [
  { userId: "u-1", role: "admin", displayName: "Alice" } as NormalizedChannelMember,
  { userId: "u-2", role: "member", displayName: "Bob" } as NormalizedChannelMember,
]

const usersMap: Record<string, ChatUserSummary> = {
  "u-1": {
    id: "u-1",
    name: "Alice",
    initials: "AL",
    email: "alice@example.com",
    online: true,
  } as ChatUserSummary,
  "u-2": {
    id: "u-2",
    name: "Bob",
    initials: "BO",
    email: "bob@example.com",
    online: false,
  } as ChatUserSummary,
}

describe("ChatChannelMembersSection", () => {
  beforeEach(() => {
    removeMutate.mockClear()
  })

  afterEach(cleanup)

  it("renders member count, (You) marker, Admin badge, and invite box for admins", () => {
    render(
      <ChatChannelMembersSection
        channelId="ch-1"
        members={members}
        allUsers={Object.values(usersMap)}
        currentUserId="u-1"
        canManageMembers
        isDirect={false}
        getUserSummary={(id) => usersMap[id]}
      />
    )

    expect(screen.getByText("Members (2)")).toBeInTheDocument()
    expect(screen.getByTestId("invite-box")).toBeInTheDocument()
    expect(screen.getByText("Alice (You)")).toBeInTheDocument()
    expect(screen.getByText("Admin")).toBeInTheDocument()
    expect(screen.getByText("Online")).toBeInTheDocument()
    expect(screen.getByText("bob@example.com")).toBeInTheDocument()
    // Cannot remove self
    expect(screen.queryByRole("button", { name: "Remove Alice" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Remove Bob" })).toBeInTheDocument()
  })

  it("hides invite box and remove buttons for archived or direct channels", () => {
    const { rerender } = render(
      <ChatChannelMembersSection
        channelId="ch-1"
        members={members}
        allUsers={Object.values(usersMap)}
        currentUserId="u-1"
        canManageMembers
        isDirect={false}
        isArchived
        getUserSummary={(id) => usersMap[id]}
      />
    )

    expect(screen.queryByTestId("invite-box")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove Bob" })).not.toBeInTheDocument()

    rerender(
      <ChatChannelMembersSection
        channelId="ch-1"
        members={members}
        allUsers={Object.values(usersMap)}
        currentUserId="u-1"
        canManageMembers
        isDirect
        getUserSummary={(id) => usersMap[id]}
      />
    )

    expect(screen.queryByTestId("invite-box")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove Bob" })).not.toBeInTheDocument()
  })

  it("confirms and executes member removal via AlertDialog", async () => {
    const user = userEvent.setup()

    render(
      <ChatChannelMembersSection
        channelId="ch-1"
        members={members}
        allUsers={Object.values(usersMap)}
        currentUserId="u-1"
        canManageMembers
        isDirect={false}
        getUserSummary={(id) => usersMap[id]}
      />
    )

    await user.click(screen.getByRole("button", { name: "Remove Bob" }))
    expect(screen.getByRole("alertdialog", { name: "Remove member?" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Remove" }))
    expect(removeMutate).toHaveBeenCalledWith({
      path: { id: "ch-1", userId: "u-2" },
    })
  })
})
