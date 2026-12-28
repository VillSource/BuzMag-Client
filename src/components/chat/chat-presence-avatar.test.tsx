// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"

describe("ChatPresenceAvatar", () => {
  afterEach(cleanup)

  it("renders initials fallback when avatarUrl is omitted", () => {
    render(<ChatPresenceAvatar initials="JD" />)

    expect(screen.getByText("JD")).toBeInTheDocument()
    expect(screen.queryByLabelText("Online")).not.toBeInTheDocument()
  })

  it("renders custom children inside fallback instead of initials", () => {
    render(
      <ChatPresenceAvatar initials="CH">
        <span data-testid="channel-icon">#</span>
      </ChatPresenceAvatar>
    )

    expect(screen.getByTestId("channel-icon")).toBeInTheDocument()
    expect(screen.queryByText("CH")).not.toBeInTheDocument()
  })

  it("renders online indicator badge when online is true", () => {
    render(<ChatPresenceAvatar initials="AB" online size="lg" />)

    expect(screen.getByLabelText("Online")).toBeInTheDocument()
  })

  it("does not render online badge when online is false or avatarUrl is null", () => {
    render(<ChatPresenceAvatar initials="XY" avatarUrl={null} online={false} size="sm" />)

    expect(screen.getByText("XY")).toBeInTheDocument()
    expect(screen.queryByLabelText("Online")).not.toBeInTheDocument()
    expect(document.querySelector("img")).not.toBeInTheDocument()
  })
})
