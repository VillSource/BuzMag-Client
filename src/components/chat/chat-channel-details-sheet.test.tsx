// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatChannelDetailsSheet } from "@/components/chat/chat-channel-details-sheet"
import type { ChatUserSummary, ResolvedChatConversation } from "@/lib/chat/chat-types"

const updateMutate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-chat-mutations", () => ({
  useUpdateChatChannelMutation: () => ({
    isPending: false,
    mutate: updateMutate,
  }),
}))

vi.mock("@/components/chat/chat-channel-members-section", () => ({
  ChatChannelMembersSection: () => <div data-testid="members-section">Members</div>,
}))

vi.mock("@/components/chat/chat-channel-lifecycle-actions", () => ({
  ChannelLifecycleActions: ({ onDone }: { onDone: () => void }) => (
    <button type="button" onClick={onDone}>
      Trigger lifecycle done
    </button>
  ),
}))

function makeConversation(
  overrides: Partial<ResolvedChatConversation> = {}
): ResolvedChatConversation {
  return {
    id: "ch-1",
    kind: "channel",
    title: "Engineering",
    subtitle: "Eng team channel",
    isPrivate: false,
    isArchived: false,
    isCurrentUserAdmin: true,
    raw: {
      name: "Engineering",
      description: "Eng team channel",
      members: [],
    },
    ...overrides,
  } as ResolvedChatConversation
}

describe("ChatChannelDetailsSheet", () => {
  beforeEach(() => {
    updateMutate.mockClear()
  })

  afterEach(cleanup)

  it("returns null when conversation is undefined", () => {
    render(
      <ChatChannelDetailsSheet
        open
        onOpenChange={vi.fn()}
        conversation={undefined}
        allUsers={[]}
        currentUserId="u-1"
        getUserSummary={(id) => ({ id, name: id, initials: "U", online: false }) as ChatUserSummary}
        onLeftOrArchived={vi.fn()}
      />
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("shows channel settings editor for admins, guards dirty state, and submits trimmed values", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onLeftOrArchived = vi.fn()

    render(
      <ChatChannelDetailsSheet
        open
        onOpenChange={onOpenChange}
        conversation={makeConversation()}
        allUsers={[]}
        currentUserId="u-1"
        getUserSummary={(id) => ({ id, name: id, initials: "U", online: false }) as ChatUserSummary}
        onLeftOrArchived={onLeftOrArchived}
      />
    )

    const saveBtn = screen.getByRole("button", { name: "Save changes" })
    expect(saveBtn).toBeDisabled()

    const nameInput = screen.getByLabelText("Name")
    await user.clear(nameInput)
    await user.type(nameInput, "  Platform  ")

    const descInput = screen.getByLabelText("Description")
    await user.clear(descInput)

    await user.click(screen.getByRole("switch", { name: "Private channel" }))
    expect(saveBtn).toBeEnabled()

    await user.click(saveBtn)
    expect(updateMutate).toHaveBeenCalledWith({
      path: { id: "ch-1" },
      body: {
        name: "Platform",
        description: null,
        isPrivate: true,
      },
    })

    await user.click(screen.getByRole("button", { name: "Trigger lifecycle done" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onLeftOrArchived).toHaveBeenCalledTimes(1)
  })

  it("hides settings editor and lifecycle actions for direct conversations", () => {
    render(
      <ChatChannelDetailsSheet
        open
        onOpenChange={vi.fn()}
        conversation={makeConversation({ kind: "direct", title: "Alice" })}
        allUsers={[]}
        currentUserId="u-1"
        getUserSummary={(id) => ({ id, name: id, initials: "U", online: false }) as ChatUserSummary}
        onLeftOrArchived={vi.fn()}
      />
    )

    expect(screen.queryByText("Channel Settings")).not.toBeInTheDocument()
    expect(screen.getByTestId("members-section")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Trigger lifecycle done" })).not.toBeInTheDocument()
  })
})
