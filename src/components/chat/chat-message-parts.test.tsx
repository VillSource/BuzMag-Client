// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ChatMessageHeaderRow,
  MessageAuthorSlot,
  MessageDesktopActionsSlot,
  MessageReplyQuoteSlot,
  SwipeReplyBackdrop,
} from "@/components/chat/chat-message-parts"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"

vi.mock("@/lib/chat/chat-formatters", () => ({
  formatMessageTimestamp: () => "10:15 AM",
}))

const author: ChatUserSummary = {
  id: "u1",
  name: "Alice",
  initials: "AL",
  online: true,
} as ChatUserSummary

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    body: "Hello",
    createdAtUtc: "2026-01-01T10:15:00Z",
    editedAtUtc: null,
    isPinned: false,
    parentMessageId: null,
    ...overrides,
  } as NormalizedChatMessage
}

describe("chat-message-parts", () => {
  afterEach(cleanup)

  it("renders ChatMessageHeaderRow for ungrouped and grouped messages", () => {
    const { rerender } = render(
      <ChatMessageHeaderRow
        message={makeMessage({ editedAtUtc: "2026-01-01T10:20:00Z", isPinned: true })}
        authorName="Alice"
        isGrouped={false}
        isDeleted={false}
      />
    )
    expect(screen.getByText("Alice")).toBeInTheDocument()
    expect(screen.getByText("10:15 AM")).toBeInTheDocument()
    expect(screen.getByText("(edited)")).toBeInTheDocument()
    expect(screen.getByText("Pinned")).toBeInTheDocument()

    rerender(
      <ChatMessageHeaderRow
        message={makeMessage()}
        authorName="Alice"
        isGrouped
        isDeleted={false}
      />
    )
    expect(screen.queryByText("Alice")).not.toBeInTheDocument()
  })

  it("handles MessageAuthorSlot visibility for me, grouped, and ungrouped", () => {
    const { rerender, container } = render(
      <MessageAuthorSlot author={author} isMe isGrouped={false} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(<MessageAuthorSlot author={author} isMe={false} isGrouped />)
    expect(screen.queryByText("AL")).not.toBeInTheDocument()

    rerender(<MessageAuthorSlot author={author} isMe={false} isGrouped={false} />)
    expect(screen.getByText("AL")).toBeInTheDocument()
  })

  it("shows SwipeReplyBackdrop only when swipe offset >= 8px", () => {
    const { rerender, container } = render(
      <SwipeReplyBackdrop swipeOffsetX={4} isReplyReady={false} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(<SwipeReplyBackdrop swipeOffsetX={60} isReplyReady />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it("renders MessageReplyQuoteSlot and invokes onJumpToMessage", async () => {
    const user = userEvent.setup()
    const onJump = vi.fn()

    const { rerender, container } = render(
      <MessageReplyQuoteSlot
        message={makeMessage()}
        isDeleted={false}
        isMe={false}
        onJumpToMessage={onJump}
      />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <MessageReplyQuoteSlot
        message={makeMessage({ parentMessageId: "p1" })}
        isDeleted={false}
        isMe={false}
        onJumpToMessage={onJump}
      />
    )
    await user.click(
      screen.getByRole("button", { name: "Jump to replied message from Earlier message" })
    )
    expect(onJump).toHaveBeenCalledWith("p1")
  })

  it("hides MessageDesktopActionsSlot when visible is false", () => {
    const { container } = render(
      <MessageDesktopActionsSlot
        visible={false}
        message={makeMessage()}
        isMe
        canModerate={false}
        reactions={[]}
        onToggleReaction={vi.fn()}
        onReply={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
