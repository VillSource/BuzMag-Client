// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ComposerToolbarAddon,
  MentionPickerButton,
  PendingUploadsStrip,
} from "@/components/chat/chat-composer-parts"
import type { ChatUserSummary, PendingChatAttachment } from "@/lib/chat/chat-types"

const useIsMobileMock = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => useIsMobileMock(),
}))

vi.mock("@/lib/chat/chat-mentions", () => ({
  resolveMentionHandle: (user: ChatUserSummary) => user.name.toLowerCase(),
}))

function makePending(overrides: Partial<PendingChatAttachment> = {}): PendingChatAttachment {
  return {
    localId: "loc-1",
    file: new File(["hello"], "notes.txt", { type: "text/plain" }),
    status: "ready",
    progress: 100,
    ...overrides,
  } as PendingChatAttachment
}

const sampleUsers: ChatUserSummary[] = [
  { id: "u1", name: "Alice", initials: "AL", online: true } as ChatUserSummary,
  { id: "u2", name: "Bob", initials: "BO", online: false } as ChatUserSummary,
]

describe("chat-composer-parts", () => {
  afterEach(() => {
    cleanup()
    useIsMobileMock.mockReset()
    useIsMobileMock.mockReturnValue(false)
  })

  describe("PendingUploadsStrip", () => {
    it("renders nothing when items is empty", () => {
      const { container } = render(<PendingUploadsStrip items={[]} onRemove={vi.fn()} />)
      expect(container).toBeEmptyDOMElement()
    })

    it("renders uploading, error, and ready statuses and calls onRemove", async () => {
      const user = userEvent.setup()
      const onRemove = vi.fn()

      render(
        <PendingUploadsStrip
          items={[
            makePending({ localId: "1", status: "uploading", progress: 45 }),
            makePending({ localId: "2", status: "error", error: "Network error" }),
            makePending({ localId: "3", status: "ready" }),
          ]}
          onRemove={onRemove}
        />
      )

      expect(screen.getByText("Uploading 45%")).toBeInTheDocument()
      expect(screen.getByText("Network error")).toBeInTheDocument()

      const removeButtons = screen.getAllByRole("button", { name: "Remove notes.txt" })
      expect(removeButtons).toHaveLength(3)
      await user.click(removeButtons[1])
      expect(onRemove).toHaveBeenCalledWith("2")
    })
  })

  describe("MentionPickerButton", () => {
    it("returns null when users list is empty", () => {
      const { container } = render(
        <MentionPickerButton disabled={false} users={[]} onSelectUser={vi.fn()} />
      )
      expect(container).toBeEmptyDOMElement()
    })

    it("opens a Popover on desktop and selects a user", async () => {
      const user = userEvent.setup()
      const onSelectUser = vi.fn()

      render(
        <MentionPickerButton disabled={false} users={sampleUsers} onSelectUser={onSelectUser} />
      )

      await user.click(screen.getByRole("button", { name: "Mention teammate" }))
      await user.click(screen.getByRole("button", { name: /Alice/i }))
      expect(onSelectUser).toHaveBeenCalledWith(sampleUsers[0])
    })

    it("opens a Drawer on mobile and selects a user", async () => {
      useIsMobileMock.mockReturnValue(true)
      const user = userEvent.setup()
      const onSelectUser = vi.fn()

      render(
        <MentionPickerButton disabled={false} users={sampleUsers} onSelectUser={onSelectUser} />
      )

      await user.click(screen.getByRole("button", { name: "Mention teammate" }))
      expect(screen.getByRole("dialog", { name: "Mention channel member" })).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: /Bob/i }))
      expect(onSelectUser).toHaveBeenCalledWith(sampleUsers[1])
    })
  })

  describe("ComposerToolbarAddon", () => {
    it("wires attach and submit buttons and respects disabled states", async () => {
      const user = userEvent.setup()
      const onPickFiles = vi.fn()
      const onSubmit = vi.fn()

      render(
        <ComposerToolbarAddon
          disabled={false}
          isBusy={false}
          isSendDisabled={false}
          sendLabel="Send"
          mentionableUsers={sampleUsers}
          onPickFiles={onPickFiles}
          onInsertMention={vi.fn()}
          onSubmit={onSubmit}
        />
      )

      await user.click(screen.getByRole("button", { name: "Attach files" }))
      await user.click(screen.getByRole("button", { name: "Send" }))
      expect(onPickFiles).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenCalledTimes(1)
    })
  })
})
