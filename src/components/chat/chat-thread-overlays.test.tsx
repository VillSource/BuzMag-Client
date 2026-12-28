// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatThreadOverlays } from "@/components/chat/chat-thread-overlays"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

vi.mock("@/components/chat/chat-mobile-message-drawer", () => ({
  ChatMobileMessageDrawer: () => null,
}))

vi.mock("@/components/chat/chat-attachment-preview-modal", () => ({
  ChatAttachmentPreviewModal: () => null,
}))

const conversation = {
  id: "c1",
  isCurrentUserAdmin: true,
} as ResolvedChatConversation

describe("ChatThreadOverlays", () => {
  afterEach(cleanup)

  it("opens delete confirmation AlertDialog when pendingDeleteId is set and invokes onConfirmDelete", async () => {
    const user = userEvent.setup()
    const onConfirmDelete = vi.fn()
    const onCloseDeleteConfirm = vi.fn()

    render(
      <ChatThreadOverlays
        conversation={conversation}
        currentUserId="u1"
        liveMobileMessage={null}
        previewFile={null}
        pendingDeleteId="msg-99"
        onCloseMobileMenu={vi.fn()}
        onClosePreview={vi.fn()}
        onCloseDeleteConfirm={onCloseDeleteConfirm}
        onToggleReaction={vi.fn()}
        onReply={vi.fn()}
        onTogglePin={vi.fn()}
        onStartEdit={vi.fn()}
        onRequestDelete={vi.fn()}
        onConfirmDelete={onConfirmDelete}
        onDownloadFile={vi.fn()}
      />
    )

    expect(screen.getByRole("alertdialog", { name: "Delete message?" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onConfirmDelete).toHaveBeenCalledWith("msg-99")
  })

  it("disables Cancel and Delete buttons while deletion is in progress", () => {
    render(
      <ChatThreadOverlays
        conversation={conversation}
        currentUserId="u1"
        liveMobileMessage={null}
        previewFile={null}
        pendingDeleteId="msg-99"
        isDeletingMessage
        onCloseMobileMenu={vi.fn()}
        onClosePreview={vi.fn()}
        onCloseDeleteConfirm={vi.fn()}
        onToggleReaction={vi.fn()}
        onReply={vi.fn()}
        onTogglePin={vi.fn()}
        onStartEdit={vi.fn()}
        onRequestDelete={vi.fn()}
        onConfirmDelete={vi.fn()}
        onDownloadFile={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Delete/i })).toBeDisabled()
  })
})
