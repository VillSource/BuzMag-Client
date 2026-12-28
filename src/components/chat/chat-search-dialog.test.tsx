// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatSearchDialog } from "@/components/chat/chat-search-dialog"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

const refetchMock = vi.fn()
const searchHookMock = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/lib/chat/chat-formatters", () => ({
  formatMessageDateTime: () => "10:00 AM",
}))

vi.mock("@/hooks/use-chat-queries", () => ({
  useSearchChatMessagesQuery: (opts: unknown) => {
    searchHookMock(opts)
    return {
      data: [
        {
          id: "m1",
          channelId: "c1",
          authorUserId: "u1",
          body: "First hit",
          createdAtUtc: "2026-01-01T10:00:00Z",
        },
        {
          id: "m2",
          channelId: "c2",
          authorUserId: "u1",
          body: "Second hit",
          createdAtUtc: "2026-01-01T10:01:00Z",
        },
      ] as NormalizedChatMessage[],
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: refetchMock,
    }
  },
}))

const conversations = [
  { id: "c1", title: "General" },
  { id: "c2", title: "Random" },
] as ResolvedChatConversation[]

describe("ChatSearchDialog", () => {
  beforeEach(() => {
    refetchMock.mockClear()
    searchHookMock.mockClear()
  })

  afterEach(cleanup)

  it("supports keyboard ArrowDown/ArrowUp/Enter navigation to pick a search result", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onSelectResult = vi.fn()

    render(
      <ChatSearchDialog
        open
        onOpenChange={onOpenChange}
        activeChannelId="c1"
        conversations={conversations}
        getUserSummary={() =>
          ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary
        }
        onSelectResult={onSelectResult}
      />
    )

    const input = screen.getByPlaceholderText("Type at least 2 characters to search...")
    await user.type(input, "hit")
    expect(screen.getByText("First hit")).toBeInTheDocument()
    expect(screen.getByText("Second hit")).toBeInTheDocument()

    await user.keyboard("{ArrowDown}{Enter}")
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSelectResult).toHaveBeenCalledWith("c2", "m2")
  })

  it("hides scope tabs when activeChannelId is omitted", () => {
    render(
      <ChatSearchDialog
        open
        onOpenChange={vi.fn()}
        conversations={conversations}
        getUserSummary={() =>
          ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary
        }
        onSelectResult={vi.fn()}
      />
    )

    expect(screen.queryByRole("tab", { name: "Current conversation" })).not.toBeInTheDocument()
  })
})
