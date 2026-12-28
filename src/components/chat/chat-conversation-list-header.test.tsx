// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatConversationListHeader } from "@/components/chat/chat-conversation-list-header"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

describe("ChatConversationListHeader", () => {
  afterEach(cleanup)

  it("shows unread badge when totalUnread > 0 and triggers all header action buttons", async () => {
    const user = userEvent.setup()
    const onOpenSearch = vi.fn()
    const onOpenDiscover = vi.fn()
    const onOpenNewDm = vi.fn()
    const onOpenCreateChannel = vi.fn()

    render(
      <ChatConversationListHeader
        totalUnread={7}
        search=""
        filter="all"
        onSearchChange={vi.fn()}
        onFilterChange={vi.fn()}
        onOpenSearch={onOpenSearch}
        onOpenDiscover={onOpenDiscover}
        onOpenNewDm={onOpenNewDm}
        onOpenCreateChannel={onOpenCreateChannel}
      />
    )

    expect(screen.getByText("7")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Search messages" }))
    await user.click(screen.getByRole("button", { name: "Browse public channels" }))
    await user.click(screen.getByRole("button", { name: "New direct message" }))
    await user.click(screen.getByRole("button", { name: "Create channel" }))

    expect(onOpenSearch).toHaveBeenCalledTimes(1)
    expect(onOpenDiscover).toHaveBeenCalledTimes(1)
    expect(onOpenNewDm).toHaveBeenCalledTimes(1)
    expect(onOpenCreateChannel).toHaveBeenCalledTimes(1)
  })

  it("clears search filter via Escape key and Clear filter button", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()

    render(
      <ChatConversationListHeader
        totalUnread={0}
        search="design"
        filter="all"
        onSearchChange={onSearchChange}
        onFilterChange={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenDiscover={vi.fn()}
        onOpenNewDm={vi.fn()}
        onOpenCreateChannel={vi.fn()}
      />
    )

    expect(screen.queryByText("0")).not.toBeInTheDocument()
    const input = screen.getByRole("textbox", { name: "Filter conversations" })
    await user.click(input)
    await user.keyboard("{Escape}")
    expect(onSearchChange).toHaveBeenCalledWith("")

    onSearchChange.mockClear()
    await user.click(screen.getByRole("button", { name: "Clear filter" }))
    expect(onSearchChange).toHaveBeenCalledWith("")
  })

  it("switches filter tabs cleanly", async () => {
    const user = userEvent.setup()
    const onFilterChange = vi.fn()

    render(
      <ChatConversationListHeader
        totalUnread={0}
        search=""
        filter="all"
        onSearchChange={vi.fn()}
        onFilterChange={onFilterChange}
        onOpenSearch={vi.fn()}
        onOpenDiscover={vi.fn()}
        onOpenNewDm={vi.fn()}
        onOpenCreateChannel={vi.fn()}
      />
    )

    await user.click(screen.getByRole("tab", { name: "Unread" }))
    expect(onFilterChange).toHaveBeenCalledWith("unread")
    await user.click(screen.getByRole("tab", { name: "Channels" }))
    expect(onFilterChange).toHaveBeenCalledWith("channels")
    await user.click(screen.getByRole("tab", { name: "DMs" }))
    expect(onFilterChange).toHaveBeenCalledWith("direct")
  })
})
