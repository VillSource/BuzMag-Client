// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatMentionSuggestionsMenu } from "@/components/chat/chat-mention-menu"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

vi.mock("@/lib/chat/chat-mentions", () => ({
  resolveMentionHandle: (user: ChatUserSummary) =>
    user.email?.split("@")[0] ?? user.name.toLowerCase(),
}))

function makeUser(index: number): ChatUserSummary {
  return {
    id: `u-${index}`,
    name: `User ${index}`,
    initials: `U${index}`,
    email: `user${index}@example.com`,
    online: index % 2 === 0,
    avatarUrl: null,
  } as ChatUserSummary
}

describe("ChatMentionSuggestionsMenu", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(cleanup)

  it("renders nothing when closed", () => {
    render(
      <ChatMentionSuggestionsMenu
        open={false}
        query="a"
        users={[makeUser(1)]}
        selectedIndex={0}
        onHoverIndex={vi.fn()}
        onSelectUser={vi.fn()}
      />
    )

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("shows empty message when no members match query", () => {
    render(
      <ChatMentionSuggestionsMenu
        open
        query="zzz"
        users={[]}
        selectedIndex={-1}
        onHoverIndex={vi.fn()}
        onSelectUser={vi.fn()}
      />
    )

    expect(screen.getByRole("listbox", { name: "Mention channel member" })).toBeInTheDocument()
    expect(screen.getByText(/No channel members match/i)).toHaveTextContent("@zzz")
  })

  it("renders at most 20 options and marks the selected index", () => {
    const users = Array.from({ length: 25 }, (_, i) => makeUser(i + 1))

    render(
      <ChatMentionSuggestionsMenu
        open
        query=""
        users={users}
        selectedIndex={1}
        onHoverIndex={vi.fn()}
        onSelectUser={vi.fn()}
      />
    )

    const options = screen.getAllByRole("option")
    expect(options).toHaveLength(20)
    expect(options[0]).toHaveAttribute("aria-selected", "false")
    expect(options[1]).toHaveAttribute("aria-selected", "true")
  })

  it("selects user on click, notifies hover index, and prevents mousedown blur", async () => {
    const user = userEvent.setup()
    const onHoverIndex = vi.fn()
    const onSelectUser = vi.fn()
    const alice = makeUser(1)
    const bob = makeUser(2)

    render(
      <ChatMentionSuggestionsMenu
        open
        query=""
        users={[alice, bob]}
        selectedIndex={0}
        onHoverIndex={onHoverIndex}
        onSelectUser={onSelectUser}
      />
    )

    const bobOption = screen.getByRole("option", { name: /User 2/i })
    const mouseDownEvent = new MouseEvent("mousedown", { bubbles: true, cancelable: true })
    fireEvent(bobOption, mouseDownEvent)
    expect(mouseDownEvent.defaultPrevented).toBe(true)

    await user.hover(bobOption)
    expect(onHoverIndex).toHaveBeenCalledWith(1)

    await user.click(bobOption)
    expect(onSelectUser).toHaveBeenCalledWith(bob)
  })
})
