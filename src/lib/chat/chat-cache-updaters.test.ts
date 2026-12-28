import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({
  getAccessToken: vi.fn().mockResolvedValue(null),
}))
vi.mock("@/api/client", () => ({
  API_BASE_URL: "https://api.example.com",
  stripTrailingSlashes: (url: string) => {
    let out = url
    while (out.endsWith("/")) {
      out = out.slice(0, -1)
    }
    return out
  },
  apiFetch: vi.fn(),
}))

import { listChannelMessagesQueryKey } from "@/api/generated/hooks/chat/useListChannelMessages"
import { listMessageRepliesQueryKey } from "@/api/generated/hooks/chat/useListMessageReplies"
import { listMyChannelsQueryKey } from "@/api/generated/hooks/chat/useListMyChannels"
import { chatLiveRepliesQueryKey } from "@/hooks/use-chat-older-reply-discovery"
import { CHAT_CHANNELS_PAGE_QUERY, CHAT_MESSAGES_PAGE_SIZE } from "@/hooks/use-chat-queries"
import {
  applyMessageCreatedToCache,
  applyMessageDeletedToCache,
  applyMessageUpdatedToCache,
  applyReactionChangedToCache,
  upsertLiveReplyInCache,
} from "@/lib/chat/chat-cache-updaters"
import type { NormalizedChatChannel, NormalizedChatMessage } from "@/lib/chat/chat-types"
import type { ChatMessageRealtimeDto } from "@/lib/realtime"
import { createTestQueryClient } from "@/test/utils"

function makeMsg(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m-1",
    channelId: "ch-1",
    authorUserId: "u-1",
    body: "Hello",
    parentMessageId: null,
    replyCount: 0,
    editedAtUtc: null,
    deletedAtUtc: null,
    createdAtUtc: "2026-06-01T10:00:00Z",
    attachments: [],
    reactions: [],
    isPinned: false,
    pinnedByUserId: null,
    pinnedAtUtc: null,
    ...overrides,
  }
}

function makeDto(overrides: Partial<ChatMessageRealtimeDto> = {}): ChatMessageRealtimeDto {
  return {
    id: "m-2",
    channelId: "ch-1",
    authorUserId: "u-2",
    body: "World",
    parentMessageId: null,
    replyCount: 0,
    editedAtUtc: null,
    deletedAtUtc: null,
    createdAtUtc: "2026-06-01T10:05:00Z",
    attachments: [],
    reactions: [],
    isPinned: false,
    pinnedByUserId: null,
    pinnedAtUtc: null,
    ...overrides,
  } as ChatMessageRealtimeDto
}

function makeChannel(overrides: Partial<NormalizedChatChannel> = {}): NormalizedChatChannel {
  return {
    id: "ch-1",
    name: "general",
    description: null,
    kind: "channel",
    isPrivate: false,
    isArchived: false,
    archivedAtUtc: null,
    unreadCount: 0,
    lastReadMessageId: null,
    lastMessagePreview: "",
    lastActivityAtUtc: "2026-06-01T09:00:00Z",
    createdByUserId: "u-1",
    memberCount: 2,
    members: [],
    ...overrides,
  }
}

const msgKey = (channelId: string) =>
  listChannelMessagesQueryKey({
    path: { id: channelId },
    query: { pageSize: CHAT_MESSAGES_PAGE_SIZE },
  })
const repliesKey = (parentId: string) =>
  listMessageRepliesQueryKey({ path: { id: parentId }, query: { pageSize: 50 } })
const channelsKey = () => listMyChannelsQueryKey({ query: CHAT_CHANNELS_PAGE_QUERY })

describe("chat-cache-updaters (black-box)", () => {
  it("upsertLiveReplyInCache ignores top-level messages and upserts replies by id", () => {
    const qc = createTestQueryClient()
    upsertLiveReplyInCache(qc, makeMsg({ id: "top", parentMessageId: null }))
    expect(qc.getQueryData(chatLiveRepliesQueryKey("ch-1"))).toBeUndefined()

    const r1 = makeMsg({ id: "r-1", parentMessageId: "m-1", body: "First" })
    const r1Updated = makeMsg({ id: "r-1", parentMessageId: "m-1", body: "Edited" })
    upsertLiveReplyInCache(qc, r1)
    upsertLiveReplyInCache(qc, r1Updated)
    expect(qc.getQueryData<NormalizedChatMessage[]>(chatLiveRepliesQueryKey("ch-1"))).toEqual([
      r1Updated,
    ])
  })

  it("applyMessageCreatedToCache appends top-level message in wrapped envelope and bumps unread count", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(msgKey("ch-1"), { items: [makeMsg({ id: "m-1" })], hasMore: false })
    qc.setQueryData(channelsKey(), [makeChannel({ id: "ch-1", unreadCount: 1 })])

    applyMessageCreatedToCache({
      queryClient: qc,
      dto: makeDto({ id: "m-2", authorUserId: "u-2", body: "New msg" }),
      currentUserId: "u-1",
      activeChannelId: "other",
    })

    const cached = qc.getQueryData<{ items: NormalizedChatMessage[]; hasMore: boolean }>(
      msgKey("ch-1")
    )
    expect(cached?.items.map((m) => m.id)).toEqual(["m-1", "m-2"])
    expect(cached?.hasMore).toBe(false)

    const channels = qc.getQueryData<NormalizedChatChannel[]>(channelsKey())
    expect(channels?.[0]?.unreadCount).toBe(2)
    expect(channels?.[0]?.lastMessagePreview).toBe("New msg")
  })

  it("applyMessageCreatedToCache routes replies to live replies, replies cache, and bumps parent replyCount", () => {
    const qc = createTestQueryClient()
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")
    qc.setQueryData(msgKey("ch-1"), [makeMsg({ id: "m-1", replyCount: 1 })])
    qc.setQueryData(repliesKey("m-1"), [makeMsg({ id: "r-1", parentMessageId: "m-1" })])

    applyMessageCreatedToCache({
      queryClient: qc,
      dto: makeDto({
        id: "r-2",
        parentMessageId: "m-1",
        authorUserId: "u-1",
        replyCount: 0,
        body: "Reply!",
      }),
      currentUserId: "u-1",
      activeChannelId: "ch-1",
    })

    const parentList = qc.getQueryData<NormalizedChatMessage[]>(msgKey("ch-1"))
    expect(parentList?.[0]?.replyCount).toBe(2)
    const replyList = qc.getQueryData<NormalizedChatMessage[]>(repliesKey("m-1"))
    expect(replyList?.map((m) => m.id)).toEqual(["r-1", "r-2"])
    expect(qc.getQueryData<NormalizedChatMessage[]>(chatLiveRepliesQueryKey("ch-1"))).toHaveLength(
      1
    )
    expect(invalidateSpy).toHaveBeenCalled()
  })

  it("applyMessageUpdatedToCache replaces message across channel, replies, and live replies caches", () => {
    const qc = createTestQueryClient()
    const invalidateSpy = vi.spyOn(qc, "invalidateQueries")
    qc.setQueryData(msgKey("ch-1"), [makeMsg({ id: "m-1", body: "Old" })])
    qc.setQueryData(repliesKey("m-1"), [
      makeMsg({ id: "r-1", parentMessageId: "m-1", body: "Old" }),
    ])
    qc.setQueryData(chatLiveRepliesQueryKey("ch-1"), [
      makeMsg({ id: "r-1", parentMessageId: "m-1", body: "Old" }),
    ])

    applyMessageUpdatedToCache(qc, makeDto({ id: "r-1", parentMessageId: "m-1", body: "Updated" }))
    expect(qc.getQueryData<NormalizedChatMessage[]>(repliesKey("m-1"))?.[0]?.body).toBe("Updated")
    expect(
      qc.getQueryData<NormalizedChatMessage[]>(chatLiveRepliesQueryKey("ch-1"))?.[0]?.body
    ).toBe("Updated")
    expect(invalidateSpy).toHaveBeenCalled()
  })

  it("applyMessageDeletedToCache soft-deletes messages and clears body, attachments, and pin flag", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(msgKey("ch-1"), [
      makeMsg({
        id: "m-1",
        body: "Secret",
        isPinned: true,
        attachments: [
          {
            id: "a-1",
            fileAssetId: "f-1",
            url: "https://x",
            contentType: "image/png",
            originalFileName: "pic.png",
            sizeBytes: 10,
          },
        ],
      }),
    ])
    qc.setQueryData(repliesKey("m-0"), [makeMsg({ id: "m-1", body: "Secret" })])
    qc.setQueryData(chatLiveRepliesQueryKey("ch-1"), [makeMsg({ id: "m-1", body: "Secret" })])

    applyMessageDeletedToCache(qc, { channelId: "ch-1", messageId: "m-1" })

    const updated = qc.getQueryData<NormalizedChatMessage[]>(msgKey("ch-1"))?.[0]
    expect(updated?.body).toBeNull()
    expect(updated?.attachments).toEqual([])
    expect(updated?.isPinned).toBe(false)
    expect(updated?.deletedAtUtc).toBeTruthy()
    expect(qc.getQueryData<NormalizedChatMessage[]>(repliesKey("m-0"))?.[0]?.body).toBeNull()
  })

  it("applyReactionChangedToCache adds deduplicated reactions and removes them cleanly", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(msgKey("ch-1"), [makeMsg({ id: "m-1", reactions: [] })])

    const added = {
      channelId: "ch-1",
      messageId: "m-1",
      userId: "u-2",
      emoji: "👍",
      kind: "added" as const,
    }
    applyReactionChangedToCache(qc, added)
    applyReactionChangedToCache(qc, added)
    expect(qc.getQueryData<NormalizedChatMessage[]>(msgKey("ch-1"))?.[0]?.reactions).toHaveLength(1)

    applyReactionChangedToCache(qc, { ...added, kind: "removed" })
    expect(qc.getQueryData<NormalizedChatMessage[]>(msgKey("ch-1"))?.[0]?.reactions).toEqual([])
  })

  describe("exception & defect audit (black-box)", () => {
    it("does not double-increment parent replyCount on duplicate reply event delivery when dto.replyCount is 0", () => {
      const qc = createTestQueryClient()
      qc.setQueryData(msgKey("ch-1"), [makeMsg({ id: "m-1", replyCount: 0 })])
      qc.setQueryData(repliesKey("m-1"), [])

      const duplicateReply = makeDto({
        id: "r-dup",
        parentMessageId: "m-1",
        replyCount: 0,
        body: "Hello",
      })
      applyMessageCreatedToCache({
        queryClient: qc,
        dto: duplicateReply,
        currentUserId: "u-1",
      })
      applyMessageCreatedToCache({
        queryClient: qc,
        dto: duplicateReply,
        currentUserId: "u-1",
      })

      expect(qc.getQueryData<NormalizedChatMessage[]>(repliesKey("m-1"))).toHaveLength(1)
      expect(qc.getQueryData<NormalizedChatMessage[]>(msgKey("ch-1"))?.[0]?.replyCount).toBe(1)
    })

    it("ignores malformed realtime DTOs without crashing or touching caches", () => {
      const qc = createTestQueryClient()
      qc.setQueryData(msgKey("ch-1"), [makeMsg({ id: "m-1" })])

      expect(() =>
        applyMessageCreatedToCache({
          queryClient: qc,
          dto: { id: "   ", channelId: "ch-1" } as unknown as ChatMessageRealtimeDto,
          currentUserId: "u-1",
        })
      ).not.toThrow()
      expect(() =>
        applyMessageUpdatedToCache(qc, null as unknown as ChatMessageRealtimeDto)
      ).not.toThrow()
      expect(qc.getQueryData<NormalizedChatMessage[]>(msgKey("ch-1"))).toHaveLength(1)
    })
  })
})
