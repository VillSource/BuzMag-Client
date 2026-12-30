// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ManualUserIdAdder,
  SelectedRecipientsBar,
  UserPickerScrollList,
} from "@/components/chat/chat-new-dm-parts"
import i18n from "@/lib/i18n"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

const sampleUsers: ChatUserSummary[] = [
  {
    id: "u1",
    name: "Alice",
    initials: "AL",
    email: "alice@example.com",
    online: true,
  } as ChatUserSummary,
  {
    id: "u2",
    name: "Bob",
    initials: "BO",
    email: "bob@example.com",
    online: false,
  } as ChatUserSummary,
]

describe("chat-new-dm-parts", () => {
  afterEach(cleanup)

  it("SelectedRecipientsBar hides when empty and removes selected recipients", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()

    const { rerender, container } = render(
      <SelectedRecipientsBar selectedIds={[]} users={sampleUsers} onToggle={onToggle} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <SelectedRecipientsBar
        selectedIds={["u1", "unknown-id-123456"]}
        users={sampleUsers}
        onToggle={onToggle}
      />
    )
    expect(screen.getByText("Alice")).toBeInTheDocument()
    expect(screen.getByText("unknown-id-1")).toBeInTheDocument()

    const removeButtons = screen.getAllByRole("button", { name: "Remove recipient" })
    await user.click(removeButtons[0])
    expect(onToggle).toHaveBeenCalledWith("u1")
  })

  it("UserPickerScrollList handles loading, error, empty, and selection toggling", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onToggle = vi.fn()

    const { rerender } = render(
      <UserPickerScrollList users={[]} selectedIds={[]} isLoading onToggle={onToggle} />
    )
    expect(screen.getByText("Loading people...")).toBeInTheDocument()

    rerender(
      <UserPickerScrollList
        users={[]}
        selectedIds={[]}
        isError
        onRetry={onRetry}
        onToggle={onToggle}
      />
    )
    expect(screen.getByText("Unable to load user directory.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<UserPickerScrollList users={[]} selectedIds={[]} onToggle={onToggle} />)
    expect(screen.getByText(/No directory matches found/i)).toBeInTheDocument()

    rerender(<UserPickerScrollList users={sampleUsers} selectedIds={["u1"]} onToggle={onToggle} />)
    const aliceBtn = screen.getByRole("button", { name: /Alice/i })
    expect(aliceBtn).toHaveAttribute("aria-pressed", "true")
    await user.click(screen.getByRole("button", { name: /Bob/i }))
    expect(onToggle).toHaveBeenCalledWith("u2")
  })

  it("updates a displayed validation message when the language changes", async () => {
    const user = userEvent.setup()
    render(<ManualUserIdAdder currentUserId="user" onAddId={vi.fn()} />)
    await user.type(screen.getByPlaceholderText("Or enter User ID (UUID)..."), "invalid")
    await user.click(screen.getByRole("button", { name: "Add" }))
    expect(screen.getByText("Enter a valid UUID user ID.")).toBeInTheDocument()
    await act(async () => {
      await i18n.changeLanguage("th")
    })
    expect(screen.getByText("กรอก User ID (UUID) ให้ถูกต้อง")).toBeInTheDocument()
    await act(async () => {
      await i18n.changeLanguage("en")
    })
  })

  it("ManualUserIdAdder validates UUID format and blocks adding self", async () => {
    const user = userEvent.setup()
    const onAddId = vi.fn()
    const selfId = "123e4567-e89b-12d3-a456-426614174000"
    const otherId = "223e4567-e89b-12d3-a456-426614174000"

    render(<ManualUserIdAdder currentUserId={selfId} onAddId={onAddId} />)

    const input = screen.getByPlaceholderText("Or enter User ID (UUID)...")
    const addBtn = screen.getByRole("button", { name: "Add" })
    expect(addBtn).toBeDisabled()

    await user.type(input, "not-a-uuid")
    await user.click(addBtn)
    expect(screen.getByText("Enter a valid UUID user ID.")).toBeInTheDocument()
    expect(onAddId).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, selfId)
    await user.click(addBtn)
    expect(screen.getByText("You cannot add yourself.")).toBeInTheDocument()
    expect(onAddId).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, otherId)
    await user.keyboard("{Enter}")
    expect(onAddId).toHaveBeenCalledWith(otherId)
    expect(input).toHaveValue("")
  })
})
