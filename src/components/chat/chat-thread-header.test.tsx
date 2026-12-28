// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatThreadHeader } from "@/components/chat/chat-thread-header"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

function makeConversation(
  overrides: Partial<ResolvedChatConversation> = {}
): ResolvedChatConversation {
  return {
    id: "c1",
    kind: "channel",
    title: "Engineering",
    subtitle: "Backend & frontend",
    initials: "EN",
    online: false,
    isPrivate: false,
    isArchived: false,
    memberCount: 5,
    ...overrides,
  } as ResolvedChatConversation
}

describe("ChatThreadHeader", () => {
  afterEach(cleanup)

  it("renders title, subtitle, member count, and triggers all header actions", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    const onOpenSearch = vi.fn()
    const onOpenPinned = vi.fn()
    const onOpenDetails = vi.fn()

    render(
      <ChatThreadHeader
        conversation={makeConversation()}
        typingLabel={null}
        showBackButton
        onBack={onBack}
        onOpenPinned={onOpenPinned}
        onOpenSearch={onOpenSearch}
        onOpenDetails={onOpenDetails}
      />
    )

    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.getByText("Backend & frontend")).toBeInTheDocument()
    expect(screen.getByText("5")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Back to conversations" }))
    await user.click(screen.getByRole("button", { name: "Search in conversation" }))
    await user.click(screen.getByRole("button", { name: "Pinned messages" }))
    await user.click(screen.getByRole("button", { name: "Conversation details and members" }))

    expect(onBack).toHaveBeenCalledTimes(1)
    expect(onOpenSearch).toHaveBeenCalledTimes(1)
    expect(onOpenPinned).toHaveBeenCalledTimes(1)
    expect(onOpenDetails).toHaveBeenCalledTimes(1)
  })

  it("prioritizes typingLabel over loadingLabel and subtitle, and shows Restore when archived", async () => {
    const user = userEvent.setup()
    const onRestoreChannel = vi.fn()

    const { rerender } = render(
      <ChatThreadHeader
        conversation={makeConversation({ isArchived: true, isPrivate: true })}
        typingLabel="Alice is typing..."
        showBackButton={false}
        isLoading
        loadingLabel="Syncing..."
        onOpenPinned={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenDetails={vi.fn()}
        onRestoreChannel={onRestoreChannel}
      />
    )

    expect(screen.getByText("Archived")).toBeInTheDocument()
    expect(screen.getByText("Alice is typing...")).toBeInTheDocument()
    expect(screen.queryByText("Syncing...")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Restore" }))
    expect(onRestoreChannel).toHaveBeenCalledTimes(1)

    rerender(
      <ChatThreadHeader
        conversation={makeConversation()}
        typingLabel={null}
        showBackButton={false}
        isLoading
        loadingLabel="Loading messages..."
        onOpenPinned={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenDetails={vi.fn()}
      />
    )

    expect(screen.getByText("Loading messages...")).toBeInTheDocument()
  })
})
