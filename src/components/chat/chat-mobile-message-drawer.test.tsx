// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatMobileMessageDrawer } from "@/components/chat/chat-mobile-message-drawer"
import { type NormalizedChatMessage, QUICK_REACTION_EMOJIS } from "@/lib/chat/chat-types"

vi.mock("@/lib/chat/chat-formatters", () => ({
  groupMessageReactions: () => [],
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    authorUserId: "u1",
    body: "Mobile message text",
    deletedAtUtc: null,
    isPinned: false,
    reactions: [],
    attachments: [],
    ...overrides,
  } as NormalizedChatMessage
}

describe("ChatMobileMessageDrawer", () => {
  afterEach(cleanup)

  it("auto-closes when given a tombstoned message", () => {
    const onOpenChange = vi.fn()

    render(
      <ChatMobileMessageDrawer
        message={makeMessage({ deletedAtUtc: "2026-01-01T10:00:00Z" })}
        currentUserId="u1"
        canModerate={false}
        onOpenChange={onOpenChange}
        onToggleReaction={vi.fn()}
        onReply={vi.fn()}
        onTogglePin={vi.fn()}
        onStartEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("triggers reaction, reply, pin, edit, and delete actions and closes drawer", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onToggleReaction = vi.fn()
    const onReply = vi.fn()
    const onTogglePin = vi.fn()
    const onStartEdit = vi.fn()
    const onDelete = vi.fn()
    const msg = makeMessage()

    render(
      <ChatMobileMessageDrawer
        message={msg}
        currentUserId="u1"
        canModerate={false}
        onOpenChange={onOpenChange}
        onToggleReaction={onToggleReaction}
        onReply={onReply}
        onTogglePin={onTogglePin}
        onStartEdit={onStartEdit}
        onDelete={onDelete}
      />
    )

    await user.click(screen.getByRole("button", { name: `React with ${QUICK_REACTION_EMOJIS[0]}` }))
    expect(onToggleReaction).toHaveBeenCalledWith("m1", QUICK_REACTION_EMOJIS[0], false)

    await user.click(screen.getByRole("button", { name: "Reply" }))
    expect(onReply).toHaveBeenCalledWith(msg)

    await user.click(screen.getByRole("button", { name: "Pin message" }))
    expect(onTogglePin).toHaveBeenCalledWith(msg)

    await user.click(screen.getByRole("button", { name: "Edit message" }))
    expect(onStartEdit).toHaveBeenCalledWith(msg)

    await user.click(screen.getByRole("button", { name: "Delete message" }))
    expect(onDelete).toHaveBeenCalledWith("m1")
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("hides Edit and Delete for non-owner non-moderators", () => {
    render(
      <ChatMobileMessageDrawer
        message={makeMessage({
          body: null,
          attachments: [{ id: "a1" }] as NormalizedChatMessage["attachments"],
        })}
        currentUserId="u2"
        canModerate={false}
        onOpenChange={vi.fn()}
        onToggleReaction={vi.fn()}
        onReply={vi.fn()}
        onTogglePin={vi.fn()}
        onStartEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: "Copy text" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Edit message" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Delete message" })).not.toBeInTheDocument()
  })
})
