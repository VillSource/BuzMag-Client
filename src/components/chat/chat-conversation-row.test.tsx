// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ConversationRow } from "@/components/chat/chat-conversation-row"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

function makeConversation(
  overrides: Partial<ResolvedChatConversation> = {}
): ResolvedChatConversation {
  return {
    id: "conv-1",
    kind: "channel",
    title: "Engineering",
    initials: "EN",
    online: false,
    isPrivate: false,
    isArchived: false,
    lastMessagePreview: "Deploy completed",
    lastMessageAt: "2m",
    unreadCount: 0,
    ...overrides,
  } as ResolvedChatConversation
}

describe("ConversationRow", () => {
  afterEach(cleanup)

  it("renders title, preview, timestamp, and invokes onSelect on click", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(
      <ConversationRow
        conversation={makeConversation({ unreadCount: 3 })}
        isActive
        isTyping={false}
        onSelect={onSelect}
      />
    )

    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.getByText("Deploy completed")).toBeInTheDocument()
    expect(screen.getByText("2m")).toBeInTheDocument()
    expect(screen.getByText("3")).toBeInTheDocument()

    await user.click(screen.getByRole("button"))
    expect(onSelect).toHaveBeenCalledWith("conv-1")
  })

  it("shows Typing... indicator, Archived badge, and loading spinner when active", () => {
    render(
      <ConversationRow
        conversation={makeConversation({
          kind: "direct",
          title: "Alice",
          initials: "AL",
          online: true,
          isArchived: true,
        })}
        isActive={false}
        isLoading
        isTyping
        onSelect={vi.fn()}
      />
    )

    expect(screen.getByText("Typing...")).toBeInTheDocument()
    expect(screen.queryByText("Deploy completed")).not.toBeInTheDocument()
    expect(screen.getByText("Archived")).toBeInTheDocument()
    expect(screen.getByLabelText("Loading conversation")).toBeInTheDocument()
    expect(screen.queryByText("2m")).not.toBeInTheDocument()
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true")
    expect(screen.getByLabelText("Online")).toBeInTheDocument()
  })
})
