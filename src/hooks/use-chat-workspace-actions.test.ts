// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

const {
  sendAsyncMock,
  editAsyncMock,
  deleteAsyncMock,
  pinMutateMock,
  unpinMutateMock,
  restoreMutateMock,
  toggleReactionMock,
} = vi.hoisted(() => ({
  sendAsyncMock: vi.fn(),
  editAsyncMock: vi.fn(),
  deleteAsyncMock: vi.fn(),
  pinMutateMock: vi.fn(),
  unpinMutateMock: vi.fn(),
  restoreMutateMock: vi.fn(),
  toggleReactionMock: vi.fn(),
}))

vi.mock("@/hooks/use-chat-mutations", () => ({
  useSendChatMessageMutation: () => ({ mutateAsync: sendAsyncMock, isPending: false }),
  useEditChatMessageMutation: () => ({ mutateAsync: editAsyncMock, isPending: false }),
  useDeleteChatMessageMutation: () => ({ mutateAsync: deleteAsyncMock, isPending: false }),
  useRestoreChatChannelMutation: () => ({ mutate: restoreMutateMock, isPending: false }),
  useTogglePinMessageMutation: () => ({
    pinMut: { mutate: pinMutateMock, isPending: false },
    unpinMut: { mutate: unpinMutateMock, isPending: false },
  }),
  useToggleReactionMutation: () => ({ toggleReaction: toggleReactionMock }),
}))

import { useActiveChannelActions } from "@/hooks/use-chat-workspace-actions"

describe("useActiveChannelActions", () => {
  beforeEach(() => {
    sendAsyncMock.mockReset()
    editAsyncMock.mockReset()
    deleteAsyncMock.mockReset()
    pinMutateMock.mockReset()
    unpinMutateMock.mockReset()
    restoreMutateMock.mockReset()
    toggleReactionMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("returns false for send and skips restore when activeChannelId is undefined", async () => {
    const { result } = renderHook(() => useActiveChannelActions(undefined))
    const ok = await result.current.sendChannelMessage({
      body: "hi",
      parentMessageId: null,
      attachments: null,
    })
    expect(ok).toBe(false)
    act(() => {
      result.current.restoreChannel()
    })
    expect(sendAsyncMock).not.toHaveBeenCalled()
    expect(restoreMutateMock).not.toHaveBeenCalled()
  })

  it("sends, edits, deletes, pins/unpins, restores, and returns false when mutations reject", async () => {
    sendAsyncMock.mockResolvedValueOnce({})
    editAsyncMock.mockRejectedValueOnce(new Error("forbidden"))
    deleteAsyncMock.mockResolvedValueOnce({})

    const { result } = renderHook(() => useActiveChannelActions("ch-1"))

    await expect(
      result.current.sendChannelMessage({
        body: "Hello",
        parentMessageId: null,
        attachments: null,
      })
    ).resolves.toBe(true)
    await expect(result.current.editMessage("m-1", "Edited")).resolves.toBe(false)
    await expect(result.current.deleteMessage("m-1")).resolves.toBe(true)

    act(() => {
      result.current.togglePin({ id: "m-1", isPinned: false } as NormalizedChatMessage)
      result.current.togglePin({ id: "m-2", isPinned: true } as NormalizedChatMessage)
      result.current.restoreChannel()
    })

    expect(pinMutateMock).toHaveBeenCalledWith({ path: { id: "m-1" } })
    expect(unpinMutateMock).toHaveBeenCalledWith({ path: { id: "m-2" } })
    expect(restoreMutateMock).toHaveBeenCalledWith({ path: { id: "ch-1" } })
  })
})
