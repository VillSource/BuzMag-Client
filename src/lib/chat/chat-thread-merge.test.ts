import { describe, expect, it } from "vitest"
import {
  collectReplyParentIds,
  filterVisibleReplies,
  findOldestTopLevelId,
  indexMessagesById,
  markOlderDeleted,
  mergeDeduplicatedMessages,
  mergeReplyParentsIndex,
  patchOlderMessageReactions,
  resolvePromotedHasOlder,
} from "@/lib/chat/chat-thread-merge"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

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

describe("chat-thread-merge (black-box)", () => {
  it("mergeDeduplicatedMessages keeps latest copy per id and sorts chronologically", () => {
    const merged = mergeDeduplicatedMessages([
      [
        makeMsg({ id: "m2", body: "old", createdAtUtc: "2026-06-01T12:00:00Z" }),
        makeMsg({ id: "m1", createdAtUtc: "2026-06-01T09:00:00Z" }),
      ],
      [makeMsg({ id: "m2", body: "new", createdAtUtc: "2026-06-01T12:00:00Z" })],
    ])
    expect(merged.map((m) => [m.id, m.body])).toEqual([
      ["m1", "Hello"],
      ["m2", "new"],
    ])
  })

  it("markOlderDeleted soft-deletes only the target message", () => {
    const untouched = makeMsg({ id: "other", body: "Keep" })
    expect(markOlderDeleted(untouched, "m-1", "2026-06-02T00:00:00Z")).toBe(untouched)

    const target = makeMsg({
      id: "m-1",
      body: "Remove",
      isPinned: true,
      attachments: [
        {
          id: "a1",
          fileAssetId: null,
          url: "",
          contentType: "image/png",
          originalFileName: "a.png",
          sizeBytes: 1,
        },
      ],
    })
    expect(markOlderDeleted(target, "m-1", "2026-06-02T00:00:00Z")).toMatchObject({
      body: null,
      deletedAtUtc: "2026-06-02T00:00:00Z",
      attachments: [],
      isPinned: false,
    })
  })

  it("patchOlderMessageReactions adds once and removes accurately", () => {
    const msg = makeMsg({ id: "m-1" })
    const added = patchOlderMessageReactions(msg, {
      messageId: "m-1",
      userId: "u-2",
      emoji: "👍",
      kind: "added",
    })
    expect(added.reactions).toHaveLength(1)
    const duplicate = patchOlderMessageReactions(added, {
      messageId: "m-1",
      userId: "u-2",
      emoji: "👍",
      kind: "added",
    })
    expect(duplicate).toBe(added)
    const removed = patchOlderMessageReactions(added, {
      messageId: "m-1",
      userId: "u-2",
      emoji: "👍",
      kind: "removed",
    })
    expect(removed.reactions).toEqual([])
  })

  it("collectReplyParentIds gathers unique parent IDs from base, discovered, and live replies", () => {
    const ids = collectReplyParentIds(
      [makeMsg({ id: "p1", replyCount: 2 }), makeMsg({ id: "p2", replyCount: 0 })],
      [makeMsg({ id: "p3" })],
      [makeMsg({ id: "r1", parentMessageId: "p4" }), makeMsg({ id: "r2", parentMessageId: "p1" })]
    )
    expect(ids).toEqual(["p1", "p3", "p4"])
  })

  it("filterVisibleReplies keeps replies with visible parents, target match, or inside window", () => {
    const base = [makeMsg({ id: "p1", createdAtUtc: "2026-06-01T10:00:00Z" })]
    const replies = [
      makeMsg({
        id: "r-parent-visible",
        parentMessageId: "p1",
        createdAtUtc: "2026-05-01T00:00:00Z",
      }),
      makeMsg({ id: "r-target", parentMessageId: "p-old", createdAtUtc: "2026-05-01T00:00:00Z" }),
      makeMsg({
        id: "r-in-window",
        parentMessageId: "p-old",
        createdAtUtc: "2026-06-01T11:00:00Z",
      }),
      makeMsg({ id: "r-hidden", parentMessageId: "p-old", createdAtUtc: "2026-05-01T00:00:00Z" }),
    ]
    expect(filterVisibleReplies(replies, base, "r-target").map((r) => r.id)).toEqual([
      "r-parent-visible",
      "r-target",
      "r-in-window",
    ])
  })

  it("findOldestTopLevelId prefers first non-reply message and falls back to first message", () => {
    expect(findOldestTopLevelId([])).toBeNull()
    expect(
      findOldestTopLevelId([
        makeMsg({ id: "r1", parentMessageId: "p0" }),
        makeMsg({ id: "t1", parentMessageId: null }),
      ])
    ).toBe("t1")
    expect(findOldestTopLevelId([makeMsg({ id: "r1", parentMessageId: "p0" })])).toBe("r1")
  })

  it("indexMessagesById and mergeReplyParentsIndex preserve message precedence", () => {
    const base = indexMessagesById([makeMsg({ id: "m1", body: "live" })])
    expect(mergeReplyParentsIndex(new Map(), base)).toBe(base)

    const scanned = indexMessagesById([
      makeMsg({ id: "m1", body: "scanned" }),
      makeMsg({ id: "m2", body: "older" }),
    ])
    const combined = mergeReplyParentsIndex(scanned, base)
    expect(combined.get("m1")?.body).toBe("live")
    expect(combined.get("m2")?.body).toBe("older")
  })

  it("resolvePromotedHasOlder preserves prior hasOlder when promoted window is newer", () => {
    const prev = {
      channelId: "ch-1",
      items: [makeMsg({ createdAtUtc: "2026-06-01T08:00:00Z" })],
      hasOlder: true,
    }
    expect(
      resolvePromotedHasOlder(prev, "ch-1", {
        items: [makeMsg({ createdAtUtc: "2026-06-01T10:00:00Z" })],
        hasMore: false,
      })
    ).toBe(true)
    expect(
      resolvePromotedHasOlder(prev, "ch-1", {
        items: [makeMsg({ createdAtUtc: "2026-06-01T07:00:00Z" })],
        hasMore: false,
      })
    ).toBe(false)
    expect(
      resolvePromotedHasOlder(prev, "other-ch", {
        items: [makeMsg({ createdAtUtc: "2026-06-01T10:00:00Z" })],
        hasMore: false,
      })
    ).toBe(false)
  })
})
