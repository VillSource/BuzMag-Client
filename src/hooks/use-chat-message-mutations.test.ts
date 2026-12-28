import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import { listChannelMessagesQueryKey } from "@/api/generated/hooks/chat/useListChannelMessages"
import { listMessageRepliesQueryKey } from "@/api/generated/hooks/chat/useListMessageReplies"
import { listPinnedMessagesQueryKey } from "@/api/generated/hooks/chat/useListPinnedMessages"
import { invalidateChannelMessagesCache } from "@/hooks/use-chat-message-mutations"
import { createTestQueryClient } from "@/test/utils"

describe("invalidateChannelMessagesCache", () => {
  it("invalidates messages and pinned queries for the target channel and leaves other channels untouched", () => {
    const qc = createTestQueryClient()
    const ch1Msgs = listChannelMessagesQueryKey({ path: { id: "ch-1" } })
    const ch1Pinned = listPinnedMessagesQueryKey({ path: { id: "ch-1" } })
    const ch2Msgs = listChannelMessagesQueryKey({ path: { id: "ch-2" } })
    const replyA = listMessageRepliesQueryKey({ path: { id: "msg-a" } })
    const replyB = listMessageRepliesQueryKey({ path: { id: "msg-b" } })

    qc.setQueryData(ch1Msgs, [])
    qc.setQueryData(ch1Pinned, [])
    qc.setQueryData(ch2Msgs, [])
    qc.setQueryData(replyA, [])
    qc.setQueryData(replyB, [])

    invalidateChannelMessagesCache(qc, "ch-1", "msg-a")

    expect(qc.getQueryState(ch1Msgs)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(ch1Pinned)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(replyA)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(ch2Msgs)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(replyB)?.isInvalidated).toBe(false)
  })

  it("broadly invalidates all reply threads when parentMessageId is omitted, null, or empty", () => {
    for (const parentId of [undefined, null, ""]) {
      const qc = createTestQueryClient()
      const replyA = listMessageRepliesQueryKey({ path: { id: "msg-a" } })
      const replyB = listMessageRepliesQueryKey({ path: { id: "msg-b" } })
      qc.setQueryData(replyA, [])
      qc.setQueryData(replyB, [])

      invalidateChannelMessagesCache(qc, "ch-1", parentId)

      expect(qc.getQueryState(replyA)?.isInvalidated).toBe(true)
      expect(qc.getQueryState(replyB)?.isInvalidated).toBe(true)
    }
  })

  it("treats whitespace-only parentMessageId as absent and broadly invalidates reply threads", () => {
    const qc = createTestQueryClient()
    const replyA = listMessageRepliesQueryKey({ path: { id: "msg-a" } })
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")
    qc.setQueryData(replyA, [])

    invalidateChannelMessagesCache(qc, "ch-1", "   ")

    expect(qc.getQueryState(replyA)?.isInvalidated).toBe(true)
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: [{ url: "/api/v1/chat/messages/:id/replies" }],
    })
  })
})
