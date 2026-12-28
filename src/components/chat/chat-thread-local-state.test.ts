// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { useThreadLocalUiState } from "@/components/chat/chat-thread-local-state"
import type { NormalizedChatAttachment, NormalizedChatMessage } from "@/lib/chat/chat-types"

vi.mock("@/hooks/use-chat-attachments", () => ({
  toPreviewableFileAsset: (attachment: NormalizedChatAttachment, channelId: string) => ({
    id: attachment.id,
    channelId,
    name: attachment.originalFileName,
  }),
}))

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m1",
    channelId: "c1",
    authorId: "u1",
    body: "Initial",
    createdAtUtc: "2026-01-01T00:00:00Z",
    editedAtUtc: null,
    deletedAtUtc: null,
    parentMessageId: null,
    reactions: [],
    attachments: [],
    isPinned: false,
    ...overrides,
  } as NormalizedChatMessage
}

describe("useThreadLocalUiState", () => {
  it("resolves live replyingTo message from messagesById", () => {
    const original = makeMessage({ id: "m1", body: "Before edit" })
    const updated = makeMessage({ id: "m1", body: "After edit" })
    const map1 = new Map([["m1", original]])
    const map2 = new Map([["m1", updated]])

    const { result, rerender } = renderHook(
      ({ messagesById }) => useThreadLocalUiState("ch-1", messagesById, new Map()),
      { initialProps: { messagesById: map1 } }
    )

    act(() => {
      result.current.handleStartReply(original)
    })
    expect(result.current.replyingTo?.body).toBe("Before edit")

    rerender({ messagesById: map2 })
    expect(result.current.replyingTo?.body).toBe("After edit")
  })

  it("flattens replies to root parent from replyParentsById or messagesById", () => {
    const root = makeMessage({ id: "root", body: "Root" })
    const child = makeMessage({ id: "child", parentMessageId: "root", body: "Child" })
    const orphanChild = makeMessage({ id: "orphan", parentMessageId: "missing", body: "Orphan" })

    const { result } = renderHook(() =>
      useThreadLocalUiState(
        "ch-1",
        new Map([
          ["child", child],
          ["orphan", orphanChild],
        ]),
        new Map([["root", root]])
      )
    )

    act(() => {
      result.current.handleStartReply(child)
    })
    expect(result.current.replyingTo?.id).toBe("root")

    act(() => {
      result.current.handleStartReply(orphanChild)
    })
    expect(result.current.replyingTo?.id).toBe("orphan")
  })

  it("manages edit, delete, mobile menu live message, and previewFile state", () => {
    const msg = makeMessage({ id: "m2", body: "Original" })
    const updated = makeMessage({ id: "m2", body: "Updated" })
    const attachment = {
      id: "att-1",
      fileId: "f1",
      originalFileName: "pic.png",
    } as NormalizedChatAttachment

    const { result, rerender } = renderHook(
      ({ messagesById }) => useThreadLocalUiState("ch-9", messagesById, new Map()),
      { initialProps: { messagesById: new Map([["m2", msg]]) } }
    )

    expect(result.current.previewFile).toBeNull()
    expect(result.current.liveMobileMessage).toBeNull()

    act(() => {
      result.current.handleStartEdit(msg)
      result.current.setPendingDeleteId("m2")
      result.current.setMobileMenuMessage(msg)
      result.current.setPreviewAttachment(attachment)
    })

    expect(result.current.editingMessageId).toBe("m2")
    expect(result.current.pendingDeleteId).toBe("m2")
    expect(result.current.liveMobileMessage?.body).toBe("Original")
    expect(result.current.previewFile).toEqual({
      id: "att-1",
      channelId: "ch-9",
      name: "pic.png",
    })

    rerender({ messagesById: new Map([["m2", updated]]) })
    expect(result.current.liveMobileMessage?.body).toBe("Updated")

    act(() => {
      result.current.handleCancelEdit()
    })
    expect(result.current.editingMessageId).toBeNull()
  })
})
