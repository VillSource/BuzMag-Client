import { describe, expect, it } from "vitest"
import {
  extractChannelId,
  normalizeChatChannel,
  parseChannelsList,
} from "@/lib/chat/chat-channel-parsers"

describe("chat-channel-parsers (black-box)", () => {
  describe("normalizeChatChannel", () => {
    it("returns null for invalid inputs or missing channel id", () => {
      expect(normalizeChatChannel(null)).toBeNull()
      expect(normalizeChatChannel("bad")).toBeNull()
      expect(normalizeChatChannel([])).toBeNull()
      expect(normalizeChatChannel({})).toBeNull()
      expect(normalizeChatChannel({ id: "   " })).toBeNull()
    })

    it("unwraps data envelope and normalizes direct channels, members, preview, and activity", () => {
      const channel = normalizeChatChannel({
        data: {
          channelId: "dm-1",
          kind: "DirectMessage",
          unreadCount: "3",
          archivedAtUtc: "2026-06-01T10:00:00Z",
          lastMessage: {
            body: "Hi there",
            createdAtUtc: "2026-06-01T09:00:00Z",
          },
          members: [
            "u-str",
            { userId: "u-admin", role: "Owner", fullName: "Boss" },
            { id: "u-flag", isAdmin: true, imageUrl: "https://img/a.png" },
            { invalid: true },
          ],
        },
      })

      expect(channel).toMatchObject({
        id: "dm-1",
        kind: "direct",
        isPrivate: true,
        isArchived: true,
        archivedAtUtc: "2026-06-01T10:00:00Z",
        unreadCount: 3,
        lastMessagePreview: "Hi there",
        lastActivityAtUtc: "2026-06-01T09:00:00Z",
        memberCount: 3,
      })
      expect(channel?.members.map((m) => [m.userId, m.role])).toEqual([
        ["u-str", "member"],
        ["u-admin", "admin"],
        ["u-flag", "admin"],
      ])
    })

    it("falls back preview to Shared an attachment when lastMessage has attachments only", () => {
      const channel = normalizeChatChannel({
        id: "ch-2",
        type: "PrivateChannel",
        lastMessage: { body: "  ", attachments: [{ id: "a-1" }] },
      })
      expect(channel?.isPrivate).toBe(true)
      expect(channel?.lastMessagePreview).toBe("Shared an attachment")
    })
  })

  describe("parseChannelsList", () => {
    it("parses wrapped channel arrays and drops invalid entries", () => {
      expect(parseChannelsList({ channels: [{ id: "c1" }, null, { bad: true }] })).toHaveLength(1)
      expect(parseChannelsList([{ id: "c1" }, { id: "c2" }])).toHaveLength(2)
      expect(parseChannelsList(null)).toEqual([])
    })
  })

  describe("extractChannelId", () => {
    it("extracts trimmed string id or id from channel object", () => {
      expect(extractChannelId("  ch-9 ")).toBe("ch-9")
      expect(extractChannelId("   ")).toBeNull()
      expect(extractChannelId({ channelId: "ch-10" })).toBe("ch-10")
      expect(extractChannelId({ data: { id: "ch-11" } })).toBe("ch-11")
      expect(extractChannelId(null)).toBeNull()
    })
  })

  describe("exception & defect audit (black-box)", () => {
    it("clamps negative unreadCount and memberCount to 0", () => {
      const channel = normalizeChatChannel({
        id: "ch-neg",
        unreadCount: -3,
        memberCount: -10,
      })
      expect(channel?.unreadCount).toBe(0)
      expect(channel?.memberCount).toBe(0)
    })

    it("does not misclassify channel type 'admin' as a direct message ('dm' substring collision)", () => {
      const channel = normalizeChatChannel({
        id: "ch-admin",
        type: "admin",
      })
      expect(channel?.kind).toBe("channel")
      expect(channel?.isPrivate).toBe(false)
    })
  })
})
