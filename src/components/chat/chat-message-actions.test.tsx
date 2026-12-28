// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatMessageActions } from "@/components/chat/chat-message-actions"
import { type NormalizedChatMessage, QUICK_REACTION_EMOJIS } from "@/lib/chat/chat-types"

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    body: "Hello",
    isPinned: false,
    ...overrides,
  } as NormalizedChatMessage
}

describe("ChatMessageActions", () => {
  afterEach(cleanup)

  it("lazily opens quick emoji popover and dispatches reaction", async () => {
    const user = userEvent.setup()
    const onReact = vi.fn()

    render(
      <ChatMessageActions
        message={makeMessage()}
        isMe
        canModerate={false}
        onReact={onReact}
        onReply={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Add reaction" }))
    const firstEmoji = QUICK_REACTION_EMOJIS[0]
    await user.click(screen.getByRole("button", { name: `React with ${firstEmoji}` }))
    expect(onReact).toHaveBeenCalledWith(firstEmoji)
  })

  it("shows Edit and Delete for own messages and calls Reply", async () => {
    const user = userEvent.setup()
    const onReply = vi.fn()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const onTogglePin = vi.fn()

    render(
      <ChatMessageActions
        message={makeMessage({ isPinned: true })}
        isMe
        canModerate={false}
        onReact={vi.fn()}
        onReply={onReply}
        onEdit={onEdit}
        onDelete={onDelete}
        onTogglePin={onTogglePin}
      />
    )

    await user.click(screen.getByRole("button", { name: "Reply in thread" }))
    expect(onReply).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Message actions" }))
    expect(await screen.findByText("Unpin message")).toBeInTheDocument()
    await user.click(screen.getByText("Edit message"))
    expect(onEdit).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Message actions" }))
    await user.click(await screen.findByText("Delete message"))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it("hides Edit and Delete for non-owner non-moderator users", async () => {
    const user = userEvent.setup()

    render(
      <ChatMessageActions
        message={makeMessage()}
        isMe={false}
        canModerate={false}
        allowReply={false}
        onReact={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: "Reply in thread" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Message actions" }))
    expect(await screen.findByText("Pin message")).toBeInTheDocument()
    expect(screen.queryByText("Edit message")).not.toBeInTheDocument()
    expect(screen.queryByText("Delete message")).not.toBeInTheDocument()
  })
})
