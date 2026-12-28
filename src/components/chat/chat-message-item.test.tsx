// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatThreadMessageItem } from "@/components/chat/chat-message-item"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"

vi.mock("@/components/ui/message-scroller", () => ({
  MessageScrollerItem: ({
    children,
    className,
  }: {
    children: React.ReactNode
    className?: string
  }) => <div className={className}>{children}</div>,
}))

vi.mock("@/hooks/use-mobile-message-gestures", () => ({
  useMobileMessageGestures: () => ({
    swipeOffsetX: 0,
    isSwiping: false,
    isReplyReady: false,
    touchHandlers: {},
  }),
}))

vi.mock("@/lib/chat/chat-formatters", () => ({
  formatMessageTimestamp: () => "11:00 AM",
  groupMessageReactions: () => [{ emoji: "👍", count: 1, reactedByMe: false }],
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
    authorUserId: "u1",
    body: "Hello world",
    createdAtUtc: "2026-01-01T11:00:00Z",
    editedAtUtc: null,
    deletedAtUtc: null,
    isPinned: false,
    parentMessageId: null,
    reactions: [],
    attachments: [],
    ...overrides,
  } as NormalizedChatMessage
}

describe("ChatThreadMessageItem", () => {
  afterEach(cleanup)

  it("renders message body, Seen indicator for own messages, and blocks reactions when archived", async () => {
    const user = userEvent.setup()
    const onToggleReaction = vi.fn()

    render(
      <ChatThreadMessageItem
        message={makeMessage()}
        author={author}
        currentUserId="u1"
        isArchived
        seenByCount={2}
        onToggleReaction={onToggleReaction}
        onReplyMessage={vi.fn()}
        onJumpToMessage={vi.fn()}
        onEditMessage={vi.fn()}
        onDeleteMessage={vi.fn()}
        onTogglePin={vi.fn()}
        onPreviewAttachment={vi.fn()}
      />
    )

    expect(screen.getByText("Hello world")).toBeInTheDocument()
    expect(screen.getByText("Seen")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "👍 reaction, 1" }))
    expect(onToggleReaction).not.toHaveBeenCalled()
  })

  it("renders deleted tombstone for null body with no attachments", () => {
    render(
      <ChatThreadMessageItem
        message={makeMessage({ body: null, attachments: [] })}
        author={author}
        currentUserId="u2"
        onToggleReaction={vi.fn()}
        onReplyMessage={vi.fn()}
        onJumpToMessage={vi.fn()}
        onEditMessage={vi.fn()}
        onDeleteMessage={vi.fn()}
        onTogglePin={vi.fn()}
        onPreviewAttachment={vi.fn()}
      />
    )

    expect(screen.getByText("This message was deleted.")).toBeInTheDocument()
  })

  it("calls onCancelExternalEdit after saving an edit that returns true", async () => {
    const user = userEvent.setup()
    const onEditMessage = vi.fn().mockResolvedValue(true)
    const onCancelExternalEdit = vi.fn()

    render(
      <ChatThreadMessageItem
        message={makeMessage({ body: "Before" })}
        author={author}
        currentUserId="u1"
        isExternallyEditing
        onToggleReaction={vi.fn()}
        onReplyMessage={vi.fn()}
        onJumpToMessage={vi.fn()}
        onCancelExternalEdit={onCancelExternalEdit}
        onEditMessage={onEditMessage}
        onDeleteMessage={vi.fn()}
        onTogglePin={vi.fn()}
        onPreviewAttachment={vi.fn()}
      />
    )

    const textbox = screen.getByRole("textbox")
    await user.clear(textbox)
    await user.type(textbox, "After{Enter}")
    expect(onEditMessage).toHaveBeenCalledWith("m1", "After")
    expect(onCancelExternalEdit).toHaveBeenCalledTimes(1)
  })
})
