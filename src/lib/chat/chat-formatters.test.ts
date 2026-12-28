import { afterEach, describe, expect, it, vi } from "vitest"
import {
  computeInitials,
  formatChannelActivityTime,
  formatMessageDateGroup,
  formatMessageDateTime,
  formatMessageTimestamp,
  formatTypingUsersLabel,
  groupMessageReactions,
  isConsecutiveSameAuthor,
  resolveChannelConversation,
  summarizeMessagePreview,
} from "@/lib/chat/chat-formatters"
import type {
  ChatUserSummary,
  NormalizedChatChannel,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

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

function makeChannel(overrides: Partial<NormalizedChatChannel> = {}): NormalizedChatChannel {
  return {
    id: "ch-1",
    name: "general",
    description: "Main chat",
    kind: "channel",
    isPrivate: false,
    isArchived: false,
    archivedAtUtc: null,
    unreadCount: 0,
    lastReadMessageId: null,
    lastMessagePreview: "",
    lastActivityAtUtc: null,
    createdByUserId: "u-1",
    memberCount: 2,
    members: [],
    ...overrides,
  }
}

const upperNameOf = (id: string) => id.toUpperCase()

const getUser = (userId: string, fallbackName?: string | null): ChatUserSummary => ({
  id: userId,
  name: fallbackName ?? userId,
  userName: userId,
  email: `${userId}@example.com`,
  initials: computeInitials(fallbackName ?? userId),
  avatarUrl: null,
  online: userId === "u-online",
})

describe("chat-formatters (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("computeInitials handles empty, single, and multi-word labels", () => {
    expect(computeInitials("")).toBe("U")
    expect(computeInitials("   ")).toBe("U")
    expect(computeInitials("alice")).toBe("AL")
    expect(computeInitials("Alice Marie Smith")).toBe("AS")
    expect(computeInitials("foo_bar")).toBe("FB")
  })

  it("formats timestamps, activity times, date times, and date groups", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 10, 15, 0, 0))

    const todayIso = new Date(2026, 5, 10, 9, 5, 0).toISOString()
    const yesterdayIso = new Date(2026, 5, 9, 14, 30, 0).toISOString()
    const olderIso = new Date(2026, 4, 2, 8, 15, 0).toISOString()

    expect(formatMessageTimestamp("invalid")).toBe("")
    expect(formatMessageTimestamp(todayIso)).toBe("09:05")

    expect(formatChannelActivityTime(null)).toBe("")
    expect(formatChannelActivityTime(todayIso)).toBe("09:05")
    expect(formatChannelActivityTime(yesterdayIso)).toBe("Yesterday")
    expect(formatChannelActivityTime(olderIso)).toBe("May 2")

    expect(formatMessageDateTime("bad")).toBe("")
    expect(formatMessageDateTime(todayIso)).toBe("09:05")
    expect(formatMessageDateTime(yesterdayIso)).toBe("Yesterday 14:30")
    expect(formatMessageDateTime(olderIso)).toBe("May 2, 08:15")

    expect(formatMessageDateGroup("bad")).toBe("Recent")
    expect(formatMessageDateGroup(todayIso)).toBe("Today")
    expect(formatMessageDateGroup(yesterdayIso)).toBe("Yesterday")
    expect(formatMessageDateGroup(olderIso)).toBe("May 2, 2026")
  })

  it("groupMessageReactions deduplicates same user per emoji and flags reactedByMe", () => {
    const grouped = groupMessageReactions(
      [
        { id: "1", messageId: "m1", userId: "u1", emoji: "👍", createdAtUtc: "" },
        { id: "2", messageId: "m1", userId: "u1", emoji: "👍", createdAtUtc: "" },
        { id: "3", messageId: "m1", userId: "u2", emoji: "👍", createdAtUtc: "" },
        { id: "4", messageId: "m1", userId: "u2", emoji: "🔥", createdAtUtc: "" },
      ],
      "u1"
    )
    expect(grouped).toEqual([
      { emoji: "👍", count: 2, reactedByMe: true, userIds: ["u1", "u2"] },
      { emoji: "🔥", count: 1, reactedByMe: false, userIds: ["u2"] },
    ])
  })

  it("summarizeMessagePreview prioritizes deleted > body > attachment > fallback", () => {
    expect(
      summarizeMessagePreview(makeMsg({ deletedAtUtc: "2026-06-01T00:00:00Z", body: "x" }))
    ).toBe("Message deleted")
    expect(summarizeMessagePreview(makeMsg({ body: "  Hello world  " }))).toBe("Hello world")
    expect(
      summarizeMessagePreview(
        makeMsg({
          body: "   ",
          attachments: [
            {
              id: "a1",
              fileAssetId: null,
              url: "",
              contentType: "application/pdf",
              originalFileName: "spec.pdf",
              sizeBytes: 100,
            },
          ],
        })
      )
    ).toBe("Attached spec.pdf")
    expect(summarizeMessagePreview(makeMsg({ body: null, attachments: [] }))).toBe("New message")
  })

  it("resolveChannelConversation handles named channels, self DM, 1:1 DM, and group DM", () => {
    const named = resolveChannelConversation({
      channel: makeChannel({ createdByUserId: "u-me" }),
      currentUserId: "u-me",
      getUser,
    })
    expect(named.title).toBe("general")
    expect(named.isCurrentUserAdmin).toBe(true)
    expect(named.lastMessagePreview).toBe("Main chat")

    const selfDm = resolveChannelConversation({
      channel: makeChannel({ name: null, kind: "direct", members: [] }),
      currentUserId: "u-me",
      getUser,
    })
    expect(selfDm.title).toContain("(You)")
    expect(selfDm.subtitle).toBe("Personal direct space")

    const oneOnOne = resolveChannelConversation({
      channel: makeChannel({
        name: null,
        kind: "direct",
        members: [
          {
            userId: "u-me",
            role: "member",
            lastReadMessageId: null,
            joinedAtUtc: null,
            displayName: null,
            email: null,
            avatarUrl: null,
          },
          {
            userId: "u-online",
            role: "member",
            lastReadMessageId: null,
            joinedAtUtc: null,
            displayName: "Bob",
            email: null,
            avatarUrl: null,
          },
        ],
      }),
      currentUserId: "u-me",
      getUser,
    })
    expect(oneOnOne.title).toBe("Bob")
    expect(oneOnOne.subtitle).toBe("Online")
    expect(oneOnOne.online).toBe(true)

    const groupDm = resolveChannelConversation({
      channel: makeChannel({
        name: null,
        kind: "direct",
        members: [
          {
            userId: "u-me",
            role: "member",
            lastReadMessageId: null,
            joinedAtUtc: null,
            displayName: null,
            email: null,
            avatarUrl: null,
          },
          {
            userId: "u-2",
            role: "member",
            lastReadMessageId: null,
            joinedAtUtc: null,
            displayName: "Bob",
            email: null,
            avatarUrl: null,
          },
          {
            userId: "u-3",
            role: "member",
            lastReadMessageId: null,
            joinedAtUtc: null,
            displayName: "Cara",
            email: null,
            avatarUrl: null,
          },
        ],
      }),
      currentUserId: "u-me",
      getUser,
    })
    expect(groupDm.title).toBe("Bob, Cara")
    expect(groupDm.subtitle).toBe("3 members in group DM")
  })

  it("isConsecutiveSameAuthor enforces same author, same day, and 5-minute window", () => {
    const a = makeMsg({ authorUserId: "u1", createdAtUtc: "2026-06-10T10:00:00Z" })
    const b = makeMsg({ authorUserId: "u1", createdAtUtc: "2026-06-10T10:05:00Z" })
    const c = makeMsg({ authorUserId: "u1", createdAtUtc: "2026-06-10T10:05:01Z" })
    const d = makeMsg({ authorUserId: "u2", createdAtUtc: "2026-06-10T10:01:00Z" })

    expect(isConsecutiveSameAuthor(null, a)).toBe(false)
    expect(isConsecutiveSameAuthor(a, b)).toBe(true)
    expect(isConsecutiveSameAuthor(a, c)).toBe(false)
    expect(isConsecutiveSameAuthor(a, d)).toBe(false)
  })

  it("formatTypingUsersLabel handles 0, 1, 2, and 3+ typing users", () => {
    expect(formatTypingUsersLabel([], upperNameOf)).toBeNull()
    expect(formatTypingUsersLabel(["alice"], upperNameOf)).toBe("ALICE is typing...")
    expect(formatTypingUsersLabel(["alice", "bob"], upperNameOf)).toBe(
      "ALICE and BOB are typing..."
    )
    expect(formatTypingUsersLabel(["alice", "bob", "cara"], upperNameOf)).toBe(
      "ALICE and 2 others are typing..."
    )
  })
})
