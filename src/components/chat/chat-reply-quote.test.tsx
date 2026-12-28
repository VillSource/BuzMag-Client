// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatComposerReplyBanner, ChatMessageReplyQuote } from "@/components/chat/chat-reply-quote"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    channelId: "c1",
    authorId: "u1",
    body: "Hello world",
    createdAtUtc: "2026-01-01T10:00:00Z",
    editedAtUtc: null,
    deletedAtUtc: null,
    parentMessageId: null,
    reactions: [],
    attachments: [],
    isPinned: false,
    ...overrides,
  } as NormalizedChatMessage
}

describe("chat-reply-quote", () => {
  afterEach(cleanup)

  describe("ChatMessageReplyQuote", () => {
    it("renders parent author and body and triggers onJumpToParent on click", async () => {
      const user = userEvent.setup()
      const onJump = vi.fn()

      render(
        <ChatMessageReplyQuote
          parentMessageId="parent-1"
          parentMessage={makeMessage({ body: "Original text" })}
          parentAuthorName="Alice"
          isMe={false}
          onJumpToParent={onJump}
        />
      )

      const button = screen.getByRole("button", { name: "Jump to replied message from Alice" })
      expect(screen.getByText("Alice")).toBeInTheDocument()
      expect(screen.getByText("Original text")).toBeInTheDocument()

      await user.click(button)
      expect(onJump).toHaveBeenCalledWith("parent-1")
    })

    it("shows placeholder when parent message is not loaded yet", () => {
      render(
        <ChatMessageReplyQuote
          parentMessageId="missing-1"
          parentAuthorName="Bob"
          isMe
          onJumpToParent={vi.fn()}
        />
      )

      expect(screen.getByText("Click to load and jump to message")).toBeInTheDocument()
    })

    it("shows deleted message notice when parentMessage is deleted", () => {
      render(
        <ChatMessageReplyQuote
          parentMessageId="del-1"
          parentMessage={makeMessage({ deletedAtUtc: "2026-01-01T10:05:00Z", body: "Secret" })}
          parentAuthorName="Carol"
          isMe={false}
          onJumpToParent={vi.fn()}
        />
      )

      expect(screen.getByText("This message was deleted.")).toBeInTheDocument()
      expect(screen.queryByText("Secret")).not.toBeInTheDocument()
    })

    it("shows attachment filename when body is blank and attachments exist", () => {
      render(
        <ChatMessageReplyQuote
          parentMessageId="att-1"
          parentMessage={makeMessage({
            body: "   ",
            attachments: [
              {
                id: "a1",
                fileId: "f1",
                originalFileName: "report.pdf",
                contentType: "application/pdf",
                fileSizeBytes: 1024,
              } as NormalizedChatMessage["attachments"][number],
            ],
          })}
          parentAuthorName="Dan"
          isMe={false}
          onJumpToParent={vi.fn()}
        />
      )

      expect(screen.getByText("Attachment: report.pdf")).toBeInTheDocument()
    })

    it("falls back to 'Original message' when body and attachments are empty", () => {
      render(
        <ChatMessageReplyQuote
          parentMessageId="empty-1"
          parentMessage={makeMessage({ body: "", attachments: [] })}
          parentAuthorName="Eve"
          isMe={false}
          onJumpToParent={vi.fn()}
        />
      )

      expect(screen.getByText("Original message")).toBeInTheDocument()
    })
  })

  describe("ChatComposerReplyBanner", () => {
    it("displays replying-to author and snippet and calls onCancel", async () => {
      const user = userEvent.setup()
      const onCancel = vi.fn()

      render(
        <ChatComposerReplyBanner
          message={makeMessage({ body: "Let us ship today" })}
          authorName="Alice"
          onCancel={onCancel}
        />
      )

      expect(screen.getByText("Replying to Alice")).toBeInTheDocument()
      expect(screen.getByText("Let us ship today")).toBeInTheDocument()

      await user.click(screen.getByRole("button", { name: "Cancel reply" }))
      expect(onCancel).toHaveBeenCalledTimes(1)
    })
  })
})
