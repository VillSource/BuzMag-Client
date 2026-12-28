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

import { getChannelByIdQueryKey } from "@/api/generated/hooks/chat/useGetChannelById"
import { listMyChannelsQueryKey } from "@/api/generated/hooks/chat/useListMyChannels"
import { CHAT_CHANNELS_PAGE_QUERY } from "@/hooks/use-chat-queries"
import {
  applyChannelMemberReadToCache,
  applyChannelReadToCache,
  bumpChannelPreviewInCache,
} from "@/lib/chat/chat-channel-cache-updaters"
import type { NormalizedChatChannel, NormalizedChatMessage } from "@/lib/chat/chat-types"
import { createTestQueryClient } from "@/test/utils"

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
    lastMessagePreview: "old",
    lastActivityAtUtc: "2026-06-01T08:00:00Z",
    createdByUserId: "u-1",
    memberCount: 2,
    members: [
      {
        userId: "u-1",
        role: "admin",
        lastReadMessageId: "m-1",
        joinedAtUtc: null,
        displayName: "Alice",
        email: null,
        avatarUrl: null,
      },
    ],
    ...overrides,
  }
}

function makeMessage(overrides: Partial<NormalizedChatMessage> = {}): NormalizedChatMessage {
  return {
    id: "m-9",
    channelId: "ch-2",
    authorUserId: "u-2",
    body: "Latest",
    parentMessageId: null,
    replyCount: 0,
    editedAtUtc: null,
    deletedAtUtc: null,
    createdAtUtc: "2026-06-01T12:00:00Z",
    attachments: [],
    reactions: [],
    isPinned: false,
    pinnedByUserId: null,
    pinnedAtUtc: null,
    ...overrides,
  }
}

const myChannelsKey = () => listMyChannelsQueryKey({ query: CHAT_CHANNELS_PAGE_QUERY })

describe("chat-channel-cache-updaters (black-box)", () => {
  it("bumpChannelPreviewInCache updates target channel, optionally increments unread, and re-sorts newest first", () => {
    const qc = createTestQueryClient()
    // No-op when cache is empty
    bumpChannelPreviewInCache({
      queryClient: qc,
      message: makeMessage(),
      preview: "Latest",
      incrementUnread: true,
    })
    expect(qc.getQueryData(myChannelsKey())).toBeUndefined()

    qc.setQueryData(myChannelsKey(), [
      makeChannel({ id: "ch-1", lastActivityAtUtc: "2026-06-01T10:00:00Z", unreadCount: 0 }),
      makeChannel({ id: "ch-2", lastActivityAtUtc: "2026-06-01T08:00:00Z", unreadCount: 2 }),
    ])

    bumpChannelPreviewInCache({
      queryClient: qc,
      message: makeMessage({ channelId: "ch-2", createdAtUtc: "2026-06-01T12:00:00Z" }),
      preview: "Latest",
      incrementUnread: true,
    })

    const updated = qc.getQueryData<NormalizedChatChannel[]>(myChannelsKey())
    expect(updated?.map((c) => c.id)).toEqual(["ch-2", "ch-1"])
    expect(updated?.[0]?.unreadCount).toBe(3)
    expect(updated?.[0]?.lastMessagePreview).toBe("Latest")
  })

  it("applyChannelReadToCache resets unreadCount to 0 and updates lastReadMessageId", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(myChannelsKey(), [
      makeChannel({ id: "ch-1", unreadCount: 5, lastReadMessageId: "m-1" }),
      makeChannel({ id: "ch-2", unreadCount: 3, lastReadMessageId: "m-2" }),
    ])

    applyChannelReadToCache(qc, { channelId: "ch-1", lastReadMessageId: "m-9" })
    const updated = qc.getQueryData<NormalizedChatChannel[]>(myChannelsKey())
    expect(updated?.[0]?.unreadCount).toBe(0)
    expect(updated?.[0]?.lastReadMessageId).toBe("m-9")
    expect(updated?.[1]?.unreadCount).toBe(3)
  })

  it("applyChannelMemberReadToCache updates only the matching member cursor", () => {
    const qc = createTestQueryClient()
    const key = getChannelByIdQueryKey({ path: { id: "ch-1" } })
    qc.setQueryData(key, makeChannel({ id: "ch-1" }))

    applyChannelMemberReadToCache(qc, {
      channelId: "ch-1",
      userId: "u-1",
      lastReadMessageId: "m-42",
    })
    const updated = qc.getQueryData<NormalizedChatChannel>(key)
    expect(updated?.members[0]?.lastReadMessageId).toBe("m-42")
  })
})
