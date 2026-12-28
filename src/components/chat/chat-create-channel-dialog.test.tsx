// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatCreateChannelDialog } from "@/components/chat/chat-create-channel-dialog"

const createMutate = vi.fn()
let isPendingState = false

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-chat-mutations", () => ({
  useCreateChatChannelMutation: (onSuccess?: (channelId: string) => void) => ({
    isPending: isPendingState,
    mutate: (payload: unknown) => {
      createMutate(payload)
      onSuccess?.("new-ch-1")
    },
  }),
}))

describe("ChatCreateChannelDialog", () => {
  beforeEach(() => {
    createMutate.mockClear()
    isPendingState = false
  })

  afterEach(cleanup)

  it("disables Create channel for blank/whitespace name and submits trimmed payload", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onChannelCreated = vi.fn()

    render(
      <ChatCreateChannelDialog
        open
        onOpenChange={onOpenChange}
        onChannelCreated={onChannelCreated}
      />
    )

    const submitBtn = screen.getByRole("button", { name: "Create channel" })
    expect(submitBtn).toBeDisabled()

    const nameInput = screen.getByLabelText("Channel name")
    await user.type(nameInput, "   ")
    expect(submitBtn).toBeDisabled()

    await user.clear(nameInput)
    await user.type(nameInput, "  product-launch  ")
    await user.type(screen.getByLabelText("Description (optional)"), "  Launch updates  ")
    await user.click(screen.getByRole("switch", { name: "Private channel" }))

    expect(submitBtn).toBeEnabled()
    await user.click(submitBtn)

    expect(createMutate).toHaveBeenCalledWith({
      body: {
        name: "product-launch",
        description: "Launch updates",
        isPrivate: true,
      },
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onChannelCreated).toHaveBeenCalledWith("new-ch-1")
  })

  it("resets and closes on Cancel click", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(<ChatCreateChannelDialog open onOpenChange={onOpenChange} onChannelCreated={vi.fn()} />)

    await user.type(screen.getByLabelText("Channel name"), "temp")
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
