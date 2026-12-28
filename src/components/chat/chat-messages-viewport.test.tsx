// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatMessagesViewport } from "@/components/chat/chat-messages-viewport"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

vi.mock("@/components/ui/message-scroller", () => ({
  MessageScrollerProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  MessageScroller: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  MessageScrollerViewport: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  MessageScrollerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  MessageScrollerItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  MessageScrollerButton: () => null,
  useMessageScroller: () => ({ scrollToEnd: vi.fn(), scrollToMessage: vi.fn(() => true) }),
}))

vi.mock("@/hooks/use-chat-infinite-history", () => ({
  useChatInfiniteHistory: () => ({
    viewportRef: { current: null },
    handleViewportScroll: vi.fn(),
    handleUserScrollIntent: vi.fn(),
    triggerLoadOlder: vi.fn(),
  }),
}))

vi.mock("@/lib/chat/chat-thread-grouping", () => ({
  groupMessagesByDateAndBurst: (messages: NormalizedChatMessage[]) =>
    messages.map((m) => ({ kind: "message", id: m.id, message: m, isGrouped: false })),
  useAutoLoadOlderForTarget: () => false,
}))

vi.mock("@/components/chat/chat-message-item", () => ({
  ChatThreadMessageItem: ({ message }: { message: NormalizedChatMessage }) => (
    <div data-testid="thread-message">{message.body}</div>
  ),
}))

const conversation = {
  id: "ch-1",
  title: "#general",
  isArchived: false,
  isCurrentUserAdmin: false,
} as ResolvedChatConversation

const baseProps = {
  conversation,
  messages: [] as NormalizedChatMessage[],
  messagesById: new Map<string, NormalizedChatMessage>(),
  replyParentsById: new Map<string, NormalizedChatMessage>(),
  currentUserId: "u1",
  isMobile: false,
  editingMessageId: null,
  hasMoreMessages: false,
  isLoadingOlder: false,
  isLoadingMessages: false,
  seenCountByMessageId: new Map<string, number>(),
  getUserSummary: () =>
    ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary,
  onLoadOlder: vi.fn(),
  onToggleReaction: vi.fn(),
  onReplyMessage: vi.fn(),
  onJumpToMessage: vi.fn(),
  onOpenMobileMenu: vi.fn(),
  onStartEdit: vi.fn(),
  onCancelExternalEdit: vi.fn(),
  onEditMessage: vi.fn(),
  onDeleteMessage: vi.fn(),
  onTogglePin: vi.fn(),
  onPreviewAttachment: vi.fn(),
}

describe("ChatMessagesViewport", () => {
  afterEach(cleanup)

  it("renders skeleton when loading messages", () => {
    render(<ChatMessagesViewport {...baseProps} isLoadingMessages />)
    expect(screen.getByRole("status", { name: "Loading messages..." })).toBeInTheDocument()
  })

  it("renders error state with retry when empty and isError is true", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<ChatMessagesViewport {...baseProps} isError onRetry={onRetry} />)
    expect(screen.getByText("Unable to load messages")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders empty channel state when no messages exist", () => {
    render(<ChatMessagesViewport {...baseProps} />)
    expect(screen.getByText("No messages yet")).toBeInTheDocument()
  })

  it("renders messages and syncing banner during background refetch", () => {
    const msg = { id: "m1", authorUserId: "u1", body: "Viewport message" } as NormalizedChatMessage

    render(
      <ChatMessagesViewport
        {...baseProps}
        messages={[msg]}
        messagesById={new Map([["m1", msg]])}
        isFetchingMessages
      />
    )

    expect(screen.getByText("Viewport message")).toBeInTheDocument()
    expect(screen.getByText("Syncing messages...")).toBeInTheDocument()
  })
})
