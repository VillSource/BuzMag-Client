// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatMessageBubbleStack, InlineMessageEditor } from "@/components/chat/chat-message-bubble"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

vi.mock("@/components/chat/chat-message-attachments", () => ({
  ChatMessageAttachments: () => <div data-testid="attachments" />,
}))

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    body: "Hey @alice check this out",
    attachments: [],
    ...overrides,
  } as NormalizedChatMessage
}

describe("chat-message-bubble", () => {
  afterEach(cleanup)

  describe("InlineMessageEditor", () => {
    it("cancels without saving when trimmed text is unchanged", async () => {
      const user = userEvent.setup()
      const onSave = vi.fn()
      const onCancel = vi.fn()

      render(<InlineMessageEditor initialBody="Original" onSave={onSave} onCancel={onCancel} />)

      await user.click(screen.getByRole("button", { name: "Save" }))
      expect(onSave).not.toHaveBeenCalled()
      expect(onCancel).toHaveBeenCalledTimes(1)
    })

    it("saves trimmed text on Enter and cancels on Escape", async () => {
      const user = userEvent.setup()
      const onSave = vi.fn()
      const onCancel = vi.fn()

      render(<InlineMessageEditor initialBody="Old" onSave={onSave} onCancel={onCancel} />)

      const box = screen.getByRole("textbox")
      await user.clear(box)
      await user.type(box, "   ")
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled()

      await user.clear(box)
      await user.type(box, "  New body  {Enter}")
      expect(onSave).toHaveBeenCalledWith("New body")

      await user.keyboard("{Escape}")
      expect(onCancel).toHaveBeenCalledTimes(1)
    })
  })

  describe("ChatMessageBubbleStack", () => {
    it("renders deleted tombstone when isDeleted is true", () => {
      render(
        <ChatMessageBubbleStack
          message={makeMessage()}
          isMe={false}
          isDeleted
          isEditing={false}
          reactions={[]}
          onCancelEdit={vi.fn()}
          onSaveEdit={vi.fn()}
          onToggleReaction={vi.fn()}
          onPreviewAttachment={vi.fn()}
        />
      )

      expect(screen.getByText("This message was deleted.")).toBeInTheDocument()
      expect(screen.queryByText("@alice")).not.toBeInTheDocument()
    })

    it("highlights @mentions inside message body", () => {
      render(
        <ChatMessageBubbleStack
          message={makeMessage()}
          isMe
          isDeleted={false}
          isEditing={false}
          reactions={[{ emoji: "👍", count: 2, reactedByMe: true }]}
          onCancelEdit={vi.fn()}
          onSaveEdit={vi.fn()}
          onToggleReaction={vi.fn()}
          onPreviewAttachment={vi.fn()}
        />
      )

      expect(screen.getByText("@alice")).toHaveClass("font-semibold")
      expect(screen.getByRole("button", { name: "👍 reaction, 2" })).toBeInTheDocument()
    })

    it("renders inline editor when isEditing is true", () => {
      render(
        <ChatMessageBubbleStack
          message={makeMessage()}
          isMe
          isDeleted={false}
          isEditing
          reactions={[]}
          onCancelEdit={vi.fn()}
          onSaveEdit={vi.fn()}
          onToggleReaction={vi.fn()}
          onPreviewAttachment={vi.fn()}
        />
      )

      expect(screen.getByRole("textbox")).toHaveValue("Hey @alice check this out")
    })
  })
})
