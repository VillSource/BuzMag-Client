// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChannelMemberInviteBox } from "@/components/chat/chat-channel-invite-box"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

const mutateMock = vi.fn()
let pendingState = false

vi.mock("@/hooks/use-chat-mutations", () => ({
  useAddChatMembersMutation: (onSuccess?: () => void) => ({
    isPending: pendingState,
    mutate: (payload: unknown) => {
      mutateMock(payload)
      onSuccess?.()
    },
  }),
}))

const users: ChatUserSummary[] = [
  {
    id: "u-existing",
    name: "Existing Member",
    initials: "EM",
    email: "em@example.com",
    online: true,
  },
  {
    id: "u-alice",
    name: "Alice Johnson",
    initials: "AJ",
    email: "alice@example.com",
    online: true,
  },
  { id: "u-alex", name: "Alex Smith", initials: "AS", email: "alex@example.com", online: false },
] as ChatUserSummary[]

describe("ChannelMemberInviteBox", () => {
  beforeEach(() => {
    mutateMock.mockClear()
    pendingState = false
  })

  afterEach(cleanup)

  it("filters out existing members and shows matching suggestions", async () => {
    const user = userEvent.setup()

    render(
      <ChannelMemberInviteBox
        channelId="ch-1"
        memberIds={new Set(["u-existing"])}
        allUsers={users}
      />
    )

    const input = screen.getByPlaceholderText("Search name or paste User ID (UUID)...")
    await user.type(input, "Existing")
    expect(screen.getByText(/No matching users found/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Invite/i })).toBeDisabled()

    await user.clear(input)
    await user.type(input, "al")
    expect(screen.getByRole("button", { name: /Alice Johnson/i })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Alex Smith/i })).toBeInTheDocument()
    // Multiple matches => direct Invite button remains disabled
    expect(screen.getByRole("button", { name: /Invite/i })).toBeDisabled()
  })

  it("invites directly when a single match is found and clears query on success", async () => {
    const user = userEvent.setup()

    render(
      <ChannelMemberInviteBox
        channelId="ch-1"
        memberIds={new Set(["u-existing"])}
        allUsers={users}
      />
    )

    const input = screen.getByPlaceholderText("Search name or paste User ID (UUID)...")
    await user.type(input, "Alice")

    const inviteBtn = screen.getByRole("button", { name: "Invite" })
    expect(inviteBtn).toBeEnabled()
    await user.click(inviteBtn)

    expect(mutateMock).toHaveBeenCalledWith({
      path: { id: "ch-1" },
      body: { userIds: ["u-alice"] },
    })
    expect(input).toHaveValue("")
  })

  it("accepts a valid UUID and ignores Enter while IME composing", async () => {
    const user = userEvent.setup()
    const uuid = "123e4567-e89b-12d3-a456-426614174000"

    render(<ChannelMemberInviteBox channelId="ch-2" memberIds={new Set()} allUsers={users} />)

    const input = screen.getByPlaceholderText("Search name or paste User ID (UUID)...")
    await user.type(input, uuid)

    // IME composing Enter should not trigger mutation
    fireEvent.keyDown(input, { key: "Enter", isComposing: true })
    expect(mutateMock).not.toHaveBeenCalled()

    await user.keyboard("{Enter}")
    expect(mutateMock).toHaveBeenCalledWith({
      path: { id: "ch-2" },
      body: { userIds: [uuid] },
    })
  })

  it("disables Invite button and suggestion buttons when mutation is pending", async () => {
    pendingState = true
    const user = userEvent.setup()

    render(<ChannelMemberInviteBox channelId="ch-1" memberIds={new Set()} allUsers={users} />)

    await user.type(screen.getByPlaceholderText("Search name or paste User ID (UUID)..."), "Alice")
    expect(screen.getByRole("button", { name: /Invite/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Alice Johnson/i })).toBeDisabled()
  })
})
