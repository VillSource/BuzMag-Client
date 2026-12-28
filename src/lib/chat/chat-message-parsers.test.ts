import { describe, expect, it } from "vitest"
import {
  extractItemsArray,
  isJsonRecord,
  normalizeChatAttachment,
  normalizeChatMessage,
  normalizeChatReaction,
  parseMessagesList,
  parseMessagesPage,
  pickTrimmedString,
  sortMessagesChronologically,
  toFiniteNumber,
} from "@/lib/chat/chat-message-parsers"

describe("chat-message-parsers (black-box)", () => {
  it("isJsonRecord rejects primitives, null, and arrays", () => {
    expect(isJsonRecord({})).toBe(true)
    expect(isJsonRecord(null)).toBe(false)
    expect(isJsonRecord([])).toBe(false)
    expect(isJsonRecord("str")).toBe(false)
  })

  it("pickTrimmedString returns first non-blank string value", () => {
    expect(pickTrimmedString({ a: "  ", b: 123, c: " hit " }, ["a", "b", "c"])).toBe("hit")
    expect(pickTrimmedString({ a: "" }, ["a", "b"])).toBeNull()
  })

  it("toFiniteNumber parses numbers and numeric strings with fallback", () => {
    expect(toFiniteNumber(42)).toBe(42)
    expect(toFiniteNumber(" 7.5 ")).toBe(7.5)
    expect(toFiniteNumber(Number.NaN, 9)).toBe(9)
    expect(toFiniteNumber("abc", 3)).toBe(3)
    expect(toFiniteNumber("   ", 1)).toBe(1)
  })

  it("extractItemsArray checks raw array and wrapper keys", () => {
    expect(extractItemsArray([1, 2])).toEqual([1, 2])
    expect(extractItemsArray({ messages: [1] })).toEqual([1])
    expect(extractItemsArray({ results: [2] })).toEqual([2])
    expect(extractItemsArray({ data: [3] })).toEqual([3])
    expect(extractItemsArray(null)).toEqual([])
    expect(extractItemsArray({})).toEqual([])
  })

  it("normalizeChatAttachment accepts id/fileAssetId/url aliases and applies defaults", () => {
    expect(normalizeChatAttachment(null)).toBeNull()
    expect(normalizeChatAttachment({})).toBeNull()
    expect(
      normalizeChatAttachment({ fileAssetId: "f-1", fileName: "doc.pdf", sizeBytes: "20" })
    ).toEqual({
      id: "f-1",
      fileAssetId: "f-1",
      url: "",
      contentType: "application/octet-stream",
      originalFileName: "doc.pdf",
      sizeBytes: 20,
    })
  })

  it("normalizeChatReaction requires emoji and userId and synthesizes id when absent", () => {
    expect(normalizeChatReaction({ emoji: "👍" })).toBeNull()
    expect(normalizeChatReaction({ userId: "u1" })).toBeNull()
    expect(
      normalizeChatReaction({
        messageId: "m1",
        userId: "u1",
        emoji: "👍",
        createdAtUtc: "2026-06-01T00:00:00Z",
      })
    ).toEqual({
      id: "m1-u1-👍",
      messageId: "m1",
      userId: "u1",
      emoji: "👍",
      createdAtUtc: "2026-06-01T00:00:00Z",
    })
  })

  it("normalizeChatMessage requires id and channelId and filters invalid child records", () => {
    expect(normalizeChatMessage({ id: "m1" })).toBeNull()
    expect(normalizeChatMessage({ channelId: "ch1" })).toBeNull()
    const msg = normalizeChatMessage({
      id: " m1 ",
      channelId: " ch1 ",
      body: "Hello",
      replyCount: "2",
      attachments: [{ id: "a1" }, null],
      reactions: [{ emoji: "❤️", userId: "u1" }, { bad: true }],
      isPinned: 1,
    })
    expect(msg).toMatchObject({
      id: "m1",
      channelId: "ch1",
      authorUserId: "unknown",
      body: "Hello",
      replyCount: 2,
      isPinned: true,
    })
    expect(msg?.attachments).toHaveLength(1)
    expect(msg?.reactions).toHaveLength(1)
  })

  it("sortMessagesChronologically returns a new sorted array without mutating input", () => {
    const mLate = normalizeChatMessage({
      id: "2",
      channelId: "c",
      createdAtUtc: "2026-06-02T00:00:00Z",
    })!
    const mEarly = normalizeChatMessage({
      id: "1",
      channelId: "c",
      createdAtUtc: "2026-06-01T00:00:00Z",
    })!
    const input = [mLate, mEarly]
    expect(sortMessagesChronologically(input).map((m) => m.id)).toEqual(["1", "2"])
    expect(input.map((m) => m.id)).toEqual(["2", "1"])
  })

  it("parseMessagesPage handles explicit hasMore/hasNext, cursors, and pageSize heuristic", () => {
    const items = [
      { id: "2", channelId: "c", createdAtUtc: "2026-06-02T00:00:00Z" },
      { id: "1", channelId: "c", createdAtUtc: "2026-06-01T00:00:00Z" },
    ]
    expect(parseMessagesPage({ items, hasMore: false }, 2)).toMatchObject({
      oldestMessageId: "1",
      hasMore: false,
    })
    expect(parseMessagesPage({ items, nextCursor: "cur-1" }, 50).hasMore).toBe(true)
    expect(parseMessagesPage(items, 2).hasMore).toBe(true)
    expect(parseMessagesPage(items, 3).hasMore).toBe(false)
    expect(parseMessagesPage([], 1)).toEqual({ items: [], oldestMessageId: null, hasMore: false })
  })

  it("parseMessagesList returns valid normalized messages without sorting", () => {
    expect(
      parseMessagesList([
        { id: "2", channelId: "c" },
        { id: "", channelId: "c" },
        { id: "1", channelId: "c" },
      ]).map((m) => m.id)
    ).toEqual(["2", "1"])
  })

  describe("exception & defect audit (black-box)", () => {
    it("clamps negative attachment sizeBytes and message replyCount to 0", () => {
      expect(normalizeChatAttachment({ id: "a-neg", sizeBytes: -50 })?.sizeBytes).toBe(0)
      expect(
        normalizeChatMessage({ id: "m-neg", channelId: "c", replyCount: -2 })?.replyCount
      ).toBe(0)
    })

    it("returns hasMore: false on an empty page even when requestedPageSize is 0 or negative", () => {
      expect(parseMessagesPage([], 0).hasMore).toBe(false)
      expect(parseMessagesPage([], -5).hasMore).toBe(false)
    })

    it("sorts timestamps by instant rather than lexicographic string order across timezone offsets", () => {
      const earlierInstant = normalizeChatMessage({
        id: "earlier-bkk",
        channelId: "c",
        createdAtUtc: "2026-06-01T10:00:00+07:00", // 03:00Z
      })!
      const laterInstant = normalizeChatMessage({
        id: "later-utc",
        channelId: "c",
        createdAtUtc: "2026-06-01T05:00:00Z", // 05:00Z
      })!
      expect(sortMessagesChronologically([laterInstant, earlierInstant]).map((m) => m.id)).toEqual([
        "earlier-bkk",
        "later-utc",
      ])
    })
  })
})
