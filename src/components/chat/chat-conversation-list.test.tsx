// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatConversationList } from "@/components/chat/chat-conversation-list"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

const sampleConversations: ResolvedChatConversation[] = [
  {
    id: "c1",
    kind: "channel",
    title: "Engineering",
    initials: "EN",
    online: false,
    isPrivate: false,
    isArchived: false,
    lastMessagePreview: "PR merged",
    lastMessageAt: "1m",
    unreadCount: 2,
  },
  {
    id: "c2",
    kind: "direct",
    title: "Alice",
    initials: "AL",
    online: true,
    isPrivate: false,
    isArchived: false,
    lastMessagePreview: "Lunch?",
    lastMessageAt: "5m",
    unreadCount: 0,
  },
] as ResolvedChatConversation[]

describe("ChatConversationList", () => {
  afterEach(cleanup)

  it("filters conversations by tab and search query and resets via Clear filter", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(
      <ChatConversationList
        conversations={sampleConversations}
        activeConversationId="c1"
        typingChannelIds={new Set(["c2"])}
        onSelectConversation={onSelect}
        onOpenCreateChannel={vi.fn()}
        onOpenNewDm={vi.fn()}
        onOpenDiscover={vi.fn()}
        onOpenSearch={vi.fn()}
      />
    )

    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.getByText("Alice")).toBeInTheDocument()
    expect(screen.getByText("Typing...")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Unread" }))
    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.queryByText("Alice")).not.toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "DMs" }))
    expect(screen.queryByText("Engineering")).not.toBeInTheDocument()
    expect(screen.getByText("Alice")).toBeInTheDocument()

    const filterInput = screen.getByRole("textbox", { name: "Filter conversations" })
    await user.type(filterInput, "nonexistent")
    expect(screen.getByText("No matching conversations")).toBeInTheDocument()

    const clearButtons = screen.getAllByRole("button", { name: "Clear filter" })
    await user.click(clearButtons[clearButtons.length - 1])
    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.getByText("Alice")).toBeInTheDocument()
  })

  it("renders error alert with retry when isError is true and list is empty", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <ChatConversationList
        conversations={[]}
        isError
        onRetry={onRetry}
        onSelectConversation={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onOpenNewDm={vi.fn()}
        onOpenDiscover={vi.fn()}
        onOpenSearch={vi.fn()}
      />
    )

    expect(screen.getByText("Unable to load conversations")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("shows All caught up empty state on Unread tab when no conversations are unread", async () => {
    const user = userEvent.setup()

    render(
      <ChatConversationList
        conversations={[sampleConversations[1]]}
        onSelectConversation={vi.fn()}
        onOpenCreateChannel={vi.fn()}
        onOpenNewDm={vi.fn()}
        onOpenDiscover={vi.fn()}
        onOpenSearch={vi.fn()}
      />
    )

    await user.click(screen.getByRole("tab", { name: "Unread" }))
    expect(screen.getByText("All caught up")).toBeInTheDocument()
  })
})
