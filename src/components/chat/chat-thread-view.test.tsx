// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatThreadView } from "@/components/chat/chat-thread-view"
import type { ChatUserSummary, ResolvedChatConversation } from "@/lib/chat/chat-types"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-chat-attachments", () => ({
  useDownloadChatAttachmentMutation: () => ({ isPending: false, mutate: vi.fn() }),
  toPreviewableFileAsset: vi.fn(() => null),
}))

vi.mock("@/lib/chat/chat-thread-grouping", () => ({
  buildSeenCountMap: () => new Map<string, number>(),
  useJumpToMessageState: () => ({
    activeTargetId: undefined,
    targetNonce: 0,
    jumpToMessage: vi.fn(),
  }),
}))

vi.mock("@/components/chat/chat-messages-viewport", () => ({
  ChatMessagesViewport: () => <div data-testid="viewport">Viewport</div>,
}))

vi.mock("@/components/chat/chat-composer", () => ({
  ChatComposer: ({
    placeholder,
    disabled,
    onSendMessage,
  }: {
    placeholder: string
    disabled?: boolean
    onSendMessage: (p: { body: string | null; attachments: null }) => Promise<boolean>
  }) => (
    <div>
      <span>{placeholder}</span>
      <span>{disabled ? "composer-disabled" : "composer-enabled"}</span>
      <button type="button" onClick={() => void onSendMessage({ body: "Hi", attachments: null })}>
        Mock Send
      </button>
    </div>
  ),
}))

vi.mock("@/components/chat/chat-thread-overlays", () => ({
  ChatThreadOverlays: () => <div data-testid="overlays" />,
}))

function makeConversation(
  overrides: Partial<ResolvedChatConversation> = {}
): ResolvedChatConversation {
  return {
    id: "c1",
    kind: "channel",
    title: "Engineering",
    subtitle: "Eng chat",
    initials: "EN",
    online: false,
    isPrivate: false,
    isArchived: false,
    memberCount: 3,
    isCurrentUserAdmin: false,
    raw: { members: [] },
    ...overrides,
  } as ResolvedChatConversation
}

describe("ChatThreadView", () => {
  afterEach(cleanup)

  it("wires header, viewport, composer, and overlays and forwards send payload", async () => {
    const user = userEvent.setup()
    const onSendMessage = vi.fn().mockResolvedValue(true)

    render(
      <ChatThreadView
        conversation={makeConversation()}
        messages={[]}
        messagesById={new Map()}
        replyParentsById={new Map()}
        currentUserId="u1"
        typingLabel={null}
        hasMoreMessages={false}
        isLoadingOlder={false}
        mentionableUsers={[]}
        getUserSummary={() =>
          ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary
        }
        onLoadOlder={vi.fn()}
        onTyping={vi.fn()}
        onSendMessage={onSendMessage}
        onToggleReaction={vi.fn()}
        onEditMessage={vi.fn()}
        onDeleteMessage={vi.fn()}
        onTogglePin={vi.fn()}
        onOpenPinned={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenDetails={vi.fn()}
      />
    )

    expect(screen.getByText("Message Engineering...")).toBeInTheDocument()
    expect(screen.getByText("composer-enabled")).toBeInTheDocument()
    expect(screen.getByTestId("viewport")).toBeInTheDocument()
    expect(screen.getByTestId("overlays")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Mock Send" }))
    expect(onSendMessage).toHaveBeenCalledWith({
      body: "Hi",
      parentMessageId: null,
      attachments: null,
    })
  })

  it("disables composer and shows archived placeholder when channel is archived", () => {
    render(
      <ChatThreadView
        conversation={makeConversation({ isArchived: true })}
        messages={[]}
        messagesById={new Map()}
        replyParentsById={new Map()}
        currentUserId="u1"
        typingLabel={null}
        hasMoreMessages={false}
        isLoadingOlder={false}
        mentionableUsers={[]}
        getUserSummary={() =>
          ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary
        }
        onLoadOlder={vi.fn()}
        onTyping={vi.fn()}
        onSendMessage={vi.fn()}
        onToggleReaction={vi.fn()}
        onEditMessage={vi.fn()}
        onDeleteMessage={vi.fn()}
        onTogglePin={vi.fn()}
        onOpenPinned={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenDetails={vi.fn()}
      />
    )

    expect(screen.getByText("This channel is archived")).toBeInTheDocument()
    expect(screen.getByText("composer-disabled")).toBeInTheDocument()
  })
})
