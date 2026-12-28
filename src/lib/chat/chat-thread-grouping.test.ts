import { afterEach, describe, expect, it, vi } from "vitest"
import { buildSeenCountMap, groupMessagesByDateAndBurst } from "@/lib/chat/chat-thread-grouping"
import type { NormalizedChannelMember, NormalizedChatMessage } from "@/lib/chat/chat-types"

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
    createdAtUtc: "2026-06-10T10:00:00Z",
    attachments: [],
    reactions: [],
    isPinned: false,
    pinnedByUserId: null,
    pinnedAtUtc: null,
    ...overrides,
  }
}

describe("chat-thread-grouping pure helpers (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("buildSeenCountMap counts other members per lastReadMessageId and ignores currentUserId and nulls", () => {
    const members: NormalizedChannelMember[] = [
      {
        userId: "me",
        role: "admin",
        lastReadMessageId: "m-1",
        joinedAtUtc: null,
        displayName: null,
        email: null,
        avatarUrl: null,
      },
      {
        userId: "u-1",
        role: "member",
        lastReadMessageId: "m-1",
        joinedAtUtc: null,
        displayName: null,
        email: null,
        avatarUrl: null,
      },
      {
        userId: "u-2",
        role: "member",
        lastReadMessageId: "m-1",
        joinedAtUtc: null,
        displayName: null,
        email: null,
        avatarUrl: null,
      },
      {
        userId: "u-3",
        role: "member",
        lastReadMessageId: "m-2",
        joinedAtUtc: null,
        displayName: null,
        email: null,
        avatarUrl: null,
      },
      {
        userId: "u-4",
        role: "member",
        lastReadMessageId: null,
        joinedAtUtc: null,
        displayName: null,
        email: null,
        avatarUrl: null,
      },
    ]
    const map = buildSeenCountMap(members, "me")
    expect(map.get("m-1")).toBe(2)
    expect(map.get("m-2")).toBe(1)
    expect(map.size).toBe(2)
  })

  it("groupMessagesByDateAndBurst inserts date markers and marks burst-grouped consecutive messages", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 10, 15, 0, 0))

    const dYesterday = new Date(2026, 5, 9, 10, 0, 0).toISOString()
    const dToday1 = new Date(2026, 5, 10, 10, 0, 0).toISOString()
    const dToday2 = new Date(2026, 5, 10, 10, 2, 0).toISOString()
    const dToday3 = new Date(2026, 5, 10, 10, 20, 0).toISOString()

    const entries = groupMessagesByDateAndBurst([
      makeMsg({ id: "m1", authorUserId: "u1", createdAtUtc: dYesterday }),
      makeMsg({ id: "m2", authorUserId: "u1", createdAtUtc: dToday1 }),
      makeMsg({ id: "m3", authorUserId: "u1", createdAtUtc: dToday2 }),
      makeMsg({ id: "m4", authorUserId: "u1", createdAtUtc: dToday3 }),
    ])

    expect(
      entries.map((e) => (e.kind === "marker" ? `M:${e.label}` : `${e.id}:${e.isGrouped}`))
    ).toEqual(["M:Yesterday", "m1:false", "M:Today", "m2:false", "m3:true", "m4:false"])
  })

  it("groupMessagesByDateAndBurst returns empty array for empty input", () => {
    expect(groupMessagesByDateAndBurst([])).toEqual([])
  })
})
