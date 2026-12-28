// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatComposer } from "@/components/chat/chat-composer"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

const clearAttachmentsMock = vi.fn()
const addFilesMock = vi.fn()
const removeAttachmentMock = vi.fn()
let uploadsMockState = {
  items: [] as unknown[],
  readyAttachments: [] as unknown[],
  isUploading: false,
}

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-chat-attachments", () => ({
  useChatComposerAttachments: () => ({
    ...uploadsMockState,
    addFiles: addFilesMock,
    removeAttachment: removeAttachmentMock,
    clearAttachments: clearAttachmentsMock,
  }),
}))

vi.mock("@/hooks/use-chat-mention-autocomplete", () => ({
  useChatMentionAutocomplete: () => ({
    isMenuOpen: false,
    query: "",
    filteredUsers: [],
    selectedIndex: 0,
    setSelectedIndex: vi.fn(),
    selectUser: vi.fn(),
    syncCaret: vi.fn(),
    handleKeyDown: () => false,
  }),
}))

describe("ChatComposer", () => {
  beforeEach(() => {
    clearAttachmentsMock.mockClear()
    addFilesMock.mockClear()
    removeAttachmentMock.mockClear()
    uploadsMockState = {
      items: [],
      readyAttachments: [],
      isUploading: false,
    }
  })

  afterEach(cleanup)

  it("keeps Send disabled for empty or whitespace-only draft and submits trimmed text on Enter", async () => {
    const user = userEvent.setup()
    const onSendMessage = vi.fn().mockResolvedValue(true)
    const onTyping = vi.fn()

    render(
      <ChatComposer
        channelId="ch-1"
        placeholder="Write a message..."
        isSending={false}
        onTyping={onTyping}
        onSendMessage={onSendMessage}
      />
    )

    const sendBtn = screen.getByRole("button", { name: "Send" })
    expect(sendBtn).toBeDisabled()

    const textbox = screen.getByPlaceholderText("Write a message...")
    await user.type(textbox, "   ")
    expect(sendBtn).toBeDisabled()

    await user.clear(textbox)
    await user.type(textbox, "  Hello team  ")
    expect(onTyping).toHaveBeenCalled()
    expect(sendBtn).toBeEnabled()

    // IME composition Enter must not submit
    fireEvent.keyDown(textbox, { key: "Enter", isComposing: true })
    expect(onSendMessage).not.toHaveBeenCalled()

    await user.keyboard("{Enter}")
    expect(onSendMessage).toHaveBeenCalledWith({
      body: "Hello team",
      attachments: null,
    })
    expect(textbox).toHaveValue("")
    expect(clearAttachmentsMock).toHaveBeenCalledTimes(1)
  })

  it("retains draft when onSendMessage resolves to false", async () => {
    const user = userEvent.setup()
    const onSendMessage = vi.fn().mockResolvedValue(false)

    render(
      <ChatComposer
        channelId="ch-1"
        placeholder="Write a message..."
        isSending={false}
        onSendMessage={onSendMessage}
      />
    )

    const textbox = screen.getByPlaceholderText("Write a message...")
    await user.type(textbox, "Keep me")
    await user.click(screen.getByRole("button", { name: "Send" }))

    expect(onSendMessage).toHaveBeenCalledWith({
      body: "Keep me",
      attachments: null,
    })
    expect(textbox).toHaveValue("Keep me")
    expect(clearAttachmentsMock).not.toHaveBeenCalled()
  })

  it("shows reply banner and cancels reply on Escape", async () => {
    const user = userEvent.setup()
    const onCancelReply = vi.fn()

    render(
      <ChatComposer
        channelId="ch-1"
        placeholder="Reply..."
        isSending={false}
        replyingTo={{
          authorName: "Alice",
          message: {
            id: "m1",
            body: "Parent message",
            attachments: [],
            deletedAtUtc: null,
          } as unknown as NormalizedChatMessage,
        }}
        onCancelReply={onCancelReply}
        onSendMessage={vi.fn()}
      />
    )

    expect(screen.getByText("Replying to Alice")).toBeInTheDocument()
    const textbox = screen.getByPlaceholderText("Reply...")
    await user.click(textbox)
    await user.keyboard("{Escape}")
    expect(onCancelReply).toHaveBeenCalledTimes(1)
  })

  it("shows Uploading or Sending labels and blocks submission while busy", () => {
    uploadsMockState = { items: [], readyAttachments: [{ fileId: "f1" }], isUploading: true }

    const { rerender } = render(
      <ChatComposer
        channelId="ch-1"
        placeholder="Write..."
        isSending={false}
        onSendMessage={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: /Uploading/i })).toBeDisabled()

    uploadsMockState = { items: [], readyAttachments: [{ fileId: "f1" }], isUploading: false }
    rerender(
      <ChatComposer channelId="ch-1" placeholder="Write..." isSending onSendMessage={vi.fn()} />
    )

    expect(screen.getByRole("button", { name: /Sending/i })).toBeDisabled()
  })
})
