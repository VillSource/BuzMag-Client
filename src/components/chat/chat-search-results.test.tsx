// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SearchResultsBody } from "@/components/chat/chat-search-results"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"

vi.mock("@/lib/chat/chat-formatters", () => ({
  formatMessageDateTime: () => "Jan 1, 10:00 AM",
}))

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    channelId: "c1",
    authorUserId: "u1",
    body: "Release notes are ready",
    createdAtUtc: "2026-01-01T10:00:00Z",
    ...overrides,
  } as NormalizedChatMessage
}

describe("SearchResultsBody", () => {
  afterEach(cleanup)

  const baseProps = {
    trimmedQuery: "",
    isLoading: false,
    isError: false,
    results: [] as NormalizedChatMessage[],
    selectedIndex: 0,
    channelMap: new Map([["c1", "#general"]]),
    getUserSummary: () =>
      ({ id: "u1", name: "Alice", initials: "AL", online: true }) as ChatUserSummary,
    onRetry: vi.fn(),
    onPick: vi.fn(),
  }

  it("shows guidance prompts when query is shorter than 2 characters", () => {
    const { rerender } = render(<SearchResultsBody {...baseProps} trimmedQuery="" />)
    expect(screen.getByText("Enter keywords to search message history.")).toBeInTheDocument()

    rerender(<SearchResultsBody {...baseProps} trimmedQuery="a" />)
    expect(screen.getByText("Type at least 2 characters to search.")).toBeInTheDocument()
  })

  it("handles loading, error retry, and empty results states", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    const { rerender } = render(
      <SearchResultsBody {...baseProps} trimmedQuery="release" isLoading />
    )
    expect(screen.getByText("Searching...")).toBeInTheDocument()

    rerender(<SearchResultsBody {...baseProps} trimmedQuery="release" isError onRetry={onRetry} />)
    expect(screen.getByText("Search failed")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<SearchResultsBody {...baseProps} trimmedQuery="release" />)
    expect(screen.getByText("No matching messages")).toBeInTheDocument()
  })

  it("renders matching rows with attachment fallback and triggers onPick", async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()

    render(
      <SearchResultsBody
        {...baseProps}
        trimmedQuery="release"
        results={[
          makeMessage({ id: "m1", body: "Release notes are ready" }),
          makeMessage({ id: "m2", channelId: "unknown", body: "" }),
        ]}
        onPick={onPick}
      />
    )

    expect(screen.getByText("#general")).toBeInTheDocument()
    expect(screen.getByText("Conversation")).toBeInTheDocument()
    expect(screen.getByText("Shared an attachment")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Release notes are ready/i }))
    expect(onPick).toHaveBeenCalledWith("c1", "m1")
  })
})
