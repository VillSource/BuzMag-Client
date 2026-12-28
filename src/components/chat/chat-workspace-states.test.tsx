// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ChatEmptyThreadState,
  ChatThreadLoadingState,
  ChatThreadNotFoundState,
  ChatWorkspaceSkeleton,
} from "@/components/chat/chat-workspace-states"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

vi.mock("@/components/chat/chat-thread-header", () => ({
  ChatThreadHeader: ({
    conversation,
    loadingLabel,
  }: {
    conversation: ResolvedChatConversation
    loadingLabel?: string
  }) => (
    <div data-testid="mock-thread-header">
      <span>{conversation.title}</span>
      <span>{loadingLabel}</span>
    </div>
  ),
}))

describe("chat-workspace-states", () => {
  afterEach(cleanup)

  it("renders ChatWorkspaceSkeleton with polite status region", () => {
    render(<ChatWorkspaceSkeleton />)

    const status = screen.getByRole("status", { name: "Loading chats" })
    expect(status).toHaveAttribute("aria-live", "polite")
  })

  it("renders ChatEmptyThreadState guidance", () => {
    render(<ChatEmptyThreadState />)

    expect(screen.getByText("Select a conversation")).toBeInTheDocument()
    expect(screen.getByText(/Unread threads stay unread until you open them/i)).toBeInTheDocument()
  })

  it("renders ChatThreadLoadingState with skeleton header when conversation is omitted", () => {
    render(<ChatThreadLoadingState showBackButton />)

    expect(screen.getByRole("status", { name: "Loading conversation" })).toBeInTheDocument()
    expect(screen.queryByTestId("mock-thread-header")).not.toBeInTheDocument()
  })

  it("renders ChatThreadLoadingState with ChatThreadHeader when conversation is provided", () => {
    const conversation = {
      id: "c1",
      title: "Engineering",
    } as ResolvedChatConversation

    render(<ChatThreadLoadingState conversation={conversation} />)

    expect(screen.getByTestId("mock-thread-header")).toHaveTextContent("Engineering")
    expect(screen.getByTestId("mock-thread-header")).toHaveTextContent("Loading messages...")
  })

  it("renders ChatThreadNotFoundState actions and invokes callbacks", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onBack = vi.fn()

    render(<ChatThreadNotFoundState onRetry={onRetry} onBack={onBack} />)

    expect(screen.getByText("Conversation unavailable")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    await user.click(screen.getByRole("button", { name: "Back to chats" }))

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("hides Retry and Back buttons when callbacks are not supplied", () => {
    render(<ChatThreadNotFoundState />)

    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Back to chats" })).not.toBeInTheDocument()
  })
})
