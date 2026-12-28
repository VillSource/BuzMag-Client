// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatPinnedSheet } from "@/components/chat/chat-pinned-sheet"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"

const refetchMock = vi.fn()
const unpinMutateMock = vi.fn()
let pinnedQueryState = {
  data: [] as NormalizedChatMessage[],
  isLoading: false,
  isError: false,
}

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/lib/chat/chat-formatters", () => ({
  formatMessageDateTime: () => "Jan 2, 12:00 PM",
}))

vi.mock("@/hooks/use-chat-queries", () => ({
  usePinnedMessagesQuery: () => ({
    ...pinnedQueryState,
    refetch: refetchMock,
  }),
}))

vi.mock("@/hooks/use-chat-mutations", () => ({
  useTogglePinMessageMutation: () => ({
    unpinMut: {
      isPending: false,
      mutate: (payload: unknown, options?: { onSettled?: () => void }) => {
        unpinMutateMock(payload)
        options?.onSettled?.()
      },
    },
  }),
}))

const getUserSummary = () =>
  ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary

describe("ChatPinnedSheet", () => {
  beforeEach(() => {
    refetchMock.mockClear()
    unpinMutateMock.mockClear()
    pinnedQueryState = { data: [], isLoading: false, isError: false }
  })

  afterEach(cleanup)

  it("handles loading, error retry, and empty states", async () => {
    const user = userEvent.setup()

    pinnedQueryState = { data: [], isLoading: true, isError: false }
    const { rerender } = render(
      <ChatPinnedSheet
        open
        onOpenChange={vi.fn()}
        channelId="c1"
        getUserSummary={getUserSummary}
        onJumpToMessage={vi.fn()}
      />
    )
    expect(screen.getByText("Loading pinned messages...")).toBeInTheDocument()

    pinnedQueryState = { data: [], isLoading: false, isError: true }
    rerender(
      <ChatPinnedSheet
        open
        onOpenChange={vi.fn()}
        channelId="c1"
        getUserSummary={getUserSummary}
        onJumpToMessage={vi.fn()}
      />
    )
    expect(screen.getByText("Unable to load pinned messages")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetchMock).toHaveBeenCalledTimes(1)

    pinnedQueryState = { data: [], isLoading: false, isError: false }
    rerender(
      <ChatPinnedSheet
        open
        onOpenChange={vi.fn()}
        channelId="c1"
        getUserSummary={getUserSummary}
        onJumpToMessage={vi.fn()}
      />
    )
    expect(screen.getByText("No pinned messages")).toBeInTheDocument()
  })

  it("jumps to and unpins pinned messages", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onJumpToMessage = vi.fn()

    pinnedQueryState = {
      data: [
        {
          id: "pm-1",
          authorUserId: "u1",
          body: "Pinned spec",
          createdAtUtc: "2026-01-02T12:00:00Z",
          attachments: [],
        } as unknown as NormalizedChatMessage,
      ],
      isLoading: false,
      isError: false,
    }

    render(
      <ChatPinnedSheet
        open
        onOpenChange={onOpenChange}
        channelId="c1"
        getUserSummary={getUserSummary}
        onJumpToMessage={onJumpToMessage}
      />
    )

    expect(screen.getByText("Pinned spec")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Unpin" }))
    expect(unpinMutateMock).toHaveBeenCalledWith({ path: { id: "pm-1" } })

    await user.click(screen.getByRole("button", { name: "Jump to message" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onJumpToMessage).toHaveBeenCalledWith("pm-1")
  })
})
