// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatNewDmDialog } from "@/components/chat/chat-new-dm-dialog"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

const dmMutate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-chat-mutations", () => ({
  useFindOrCreateDmChannelMutation: (onSuccess?: (channelId: string) => void) => ({
    isPending: false,
    mutate: (payload: unknown) => {
      dmMutate(payload)
      onSuccess?.("dm-123")
    },
  }),
}))

const users: ChatUserSummary[] = [
  { id: "me", name: "Me Myself", initials: "MM", email: "me@example.com", online: true },
  { id: "u1", name: "Alice", initials: "AL", email: "alice@example.com", online: true },
  { id: "u2", name: "Bob", initials: "BO", email: "bob@example.com", online: false },
] as ChatUserSummary[]

describe("ChatNewDmDialog", () => {
  beforeEach(() => {
    dmMutate.mockClear()
  })

  afterEach(cleanup)

  it("excludes current user, filters by search, selects recipients, and starts conversation", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onDmReady = vi.fn()

    render(
      <ChatNewDmDialog
        open
        onOpenChange={onOpenChange}
        users={users}
        currentUserId="me"
        onDmReady={onDmReady}
      />
    )

    expect(screen.queryByRole("button", { name: /Me Myself/i })).not.toBeInTheDocument()
    const startBtn = screen.getByRole("button", { name: "Start conversation" })
    expect(startBtn).toBeDisabled()

    await user.type(screen.getByPlaceholderText("Search people by name or email..."), "alice")
    expect(screen.getByRole("button", { name: /Alice/i })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Bob/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Alice/i }))
    expect(startBtn).toBeEnabled()

    await user.click(startBtn)
    expect(dmMutate).toHaveBeenCalledWith({
      body: { userIds: ["u1"] },
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onDmReady).toHaveBeenCalledWith("dm-123")
  })
})
