// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  AutoScrollAndTargetTracker,
  ChatMessagesErrorState,
  ChatMessagesSkeleton,
  ChatMessagesSyncingBanner,
  EmptyChannelMessagesState,
  JumpingToMessageBanner,
  OlderMessagesTopSentinel,
} from "@/components/chat/chat-scroller-helpers"

const scrollToEndMock = vi.fn()
const scrollToMessageMock = vi.fn(() => true)

vi.mock("@/components/ui/message-scroller", () => ({
  MessageScrollerItem: ({
    children,
    className,
  }: {
    children: React.ReactNode
    className?: string
  }) => (
    <div data-testid="scroller-item" className={className}>
      {children}
    </div>
  ),
  useMessageScroller: () => ({
    scrollToEnd: scrollToEndMock,
    scrollToMessage: scrollToMessageMock,
  }),
}))

describe("chat-scroller-helpers", () => {
  beforeEach(() => {
    scrollToEndMock.mockClear()
    scrollToMessageMock.mockClear()
    scrollToMessageMock.mockReturnValue(true)
  })

  afterEach(cleanup)

  it("renders ChatMessagesSkeleton with custom label", () => {
    render(<ChatMessagesSkeleton label="Fetching thread..." />)

    expect(screen.getByRole("status", { name: "Fetching thread..." })).toBeInTheDocument()
    expect(screen.getByText("Fetching thread...")).toBeInTheDocument()
  })

  it("renders EmptyChannelMessagesState with channel title", () => {
    render(<EmptyChannelMessagesState title="#general" />)

    expect(screen.getByText("No messages yet")).toBeInTheDocument()
    expect(
      screen.getByText("Send the first message or share a file in #general.")
    ).toBeInTheDocument()
  })

  it("renders ChatMessagesErrorState and calls onRetry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<ChatMessagesErrorState onRetry={onRetry} />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("hides Retry button in ChatMessagesErrorState when onRetry is absent", () => {
    render(<ChatMessagesErrorState />)
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument()
  })

  it("handles OlderMessagesTopSentinel states", async () => {
    const user = userEvent.setup()
    const onLoadOlder = vi.fn()

    const { rerender } = render(
      <OlderMessagesTopSentinel hasMore={false} isLoadingOlder={false} onLoadOlder={onLoadOlder} />
    )
    expect(screen.queryByTestId("scroller-item")).not.toBeInTheDocument()

    rerender(<OlderMessagesTopSentinel hasMore isLoadingOlder={false} onLoadOlder={onLoadOlder} />)
    await user.click(screen.getByRole("button", { name: "Load older messages" }))
    expect(onLoadOlder).toHaveBeenCalledTimes(1)

    rerender(<OlderMessagesTopSentinel hasMore isLoadingOlder onLoadOlder={onLoadOlder} />)
    expect(screen.getByText("Loading older messages...")).toBeInTheDocument()
  })

  it("toggles JumpingToMessageBanner and ChatMessagesSyncingBanner visibility", () => {
    const { rerender } = render(
      <>
        <JumpingToMessageBanner visible={false} />
        <ChatMessagesSyncingBanner visible={false} />
      </>
    )
    expect(screen.queryByText("Loading message...")).not.toBeInTheDocument()
    expect(screen.queryByText("Syncing messages...")).not.toBeInTheDocument()

    rerender(
      <>
        <JumpingToMessageBanner visible />
        <ChatMessagesSyncingBanner visible />
      </>
    )
    expect(screen.getByText("Loading message...")).toBeInTheDocument()
    expect(screen.getByText("Syncing messages...")).toBeInTheDocument()
  })

  it("scrolls to target message when present and falls back to DOM scrollIntoView", () => {
    vi.useFakeTimers()
    const targetEl = document.createElement("div")
    targetEl.id = "chat-msg-m42"
    targetEl.scrollIntoView = vi.fn()
    document.body.appendChild(targetEl)

    scrollToMessageMock.mockReturnValue(false)

    const { unmount } = render(
      <AutoScrollAndTargetTracker
        latestMessageId="m1"
        targetMessageId="m42"
        targetNonce={1}
        isTargetPresent
      />
    )

    vi.advanceTimersByTime(150)
    expect(scrollToMessageMock).toHaveBeenCalledWith("m42", {
      align: "center",
      behavior: "smooth",
    })
    expect(targetEl.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    })

    unmount()
    targetEl.remove()
  })

  it("auto-scrolls to end only for newly appended own messages without a jump target", () => {
    const { rerender } = render(
      <AutoScrollAndTargetTracker
        latestMessageId="m1"
        latestMessageAuthorId="me"
        currentUserId="me"
        targetMessageId={undefined}
        isTargetPresent={false}
      />
    )
    expect(scrollToEndMock).not.toHaveBeenCalled()

    // Message from someone else should not force-scroll
    rerender(
      <AutoScrollAndTargetTracker
        latestMessageId="m2"
        latestMessageAuthorId="other"
        currentUserId="me"
        targetMessageId={undefined}
        isTargetPresent={false}
      />
    )
    expect(scrollToEndMock).not.toHaveBeenCalled()

    // Own new message should scroll to end
    rerender(
      <AutoScrollAndTargetTracker
        latestMessageId="m3"
        latestMessageAuthorId="me"
        currentUserId="me"
        targetMessageId={undefined}
        isTargetPresent={false}
      />
    )
    expect(scrollToEndMock).toHaveBeenCalledWith({ behavior: "smooth" })
  })
})
