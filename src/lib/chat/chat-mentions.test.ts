import { describe, expect, it } from "vitest"
import {
  applyMentionReplacement,
  detectActiveMentionQuery,
  filterMentionableUsers,
  insertMentionAtCaret,
  resolveChannelMentionableUsers,
  resolveMentionHandle,
} from "@/lib/chat/chat-mentions"
import type { ChatUserSummary, NormalizedChannelMember } from "@/lib/chat/chat-types"

const alice: ChatUserSummary = {
  id: "u1",
  name: "Alice Smith",
  userName: "alice.s@corp.example",
  email: "alice@example.com",
  initials: "AS",
  avatarUrl: null,
  online: true,
}

const bob: ChatUserSummary = {
  id: "u2",
  name: "Bob Jones",
  userName: null,
  email: "bobby@example.com",
  initials: "BJ",
  avatarUrl: null,
  online: false,
}

const cara: ChatUserSummary = {
  id: "u3",
  name: "Cara Lee",
  userName: null,
  email: null,
  initials: "CL",
  avatarUrl: null,
  online: false,
}

describe("chat-mentions (black-box)", () => {
  describe("resolveMentionHandle", () => {
    it("prefers userName local-part > email local-part > slugified name", () => {
      expect(resolveMentionHandle(alice)).toBe("alice.s")
      expect(resolveMentionHandle(bob)).toBe("bobby")
      expect(resolveMentionHandle(cara)).toBe("cara.lee")
    })
  })

  describe("resolveChannelMentionableUsers", () => {
    it("excludes currentUserId, deduplicates members, merges fallback email/avatar, and sorts by name", () => {
      const members: NormalizedChannelMember[] = [
        {
          userId: "me",
          role: "admin",
          lastReadMessageId: null,
          joinedAtUtc: null,
          displayName: "Me",
          email: null,
          avatarUrl: null,
        },
        {
          userId: "u2",
          role: "member",
          lastReadMessageId: null,
          joinedAtUtc: null,
          displayName: "Bob",
          email: "member-bob@x",
          avatarUrl: "https://a",
        },
        {
          userId: "u2",
          role: "member",
          lastReadMessageId: null,
          joinedAtUtc: null,
          displayName: "Bob Dup",
          email: null,
          avatarUrl: null,
        },
        {
          userId: "u1",
          role: "member",
          lastReadMessageId: null,
          joinedAtUtc: null,
          displayName: "Alice",
          email: null,
          avatarUrl: null,
        },
      ]
      const result = resolveChannelMentionableUsers({
        members,
        currentUserId: "me",
        getUserSummary: (id) => (id === "u1" ? alice : bob),
      })
      expect(result.map((u) => u.id)).toEqual(["u1", "u2"])
      expect(result[1]?.avatarUrl).toBe("https://a")
    })
  })

  describe("detectActiveMentionQuery", () => {
    it("detects @query at start of string or after whitespace and ignores email addresses", () => {
      expect(detectActiveMentionQuery("@al", 3)).toEqual({
        startIndex: 0,
        endIndex: 3,
        query: "al",
      })
      expect(detectActiveMentionQuery("hi @bob.j next", 9)).toEqual({
        startIndex: 3,
        endIndex: 9,
        query: "bob.j",
      })
      expect(detectActiveMentionQuery("email@domain", 12)).toBeNull()
      expect(detectActiveMentionQuery("hello", 5)).toBeNull()
      expect(detectActiveMentionQuery("@", 99)).toEqual({ startIndex: 0, endIndex: 1, query: "" })
    })
  })

  describe("filterMentionableUsers", () => {
    it("returns full list on blank query and matches name, handle, userName, or email", () => {
      expect(filterMentionableUsers([alice, bob, cara], "   ")).toHaveLength(3)
      expect(filterMentionableUsers([alice, bob, cara], "BOBBY").map((u) => u.id)).toEqual(["u2"])
      expect(filterMentionableUsers([alice, bob, cara], "cara.lee").map((u) => u.id)).toEqual([
        "u3",
      ])
      expect(filterMentionableUsers([alice, bob, cara], "zzz")).toEqual([])
    })
  })

  describe("applyMentionReplacement & insertMentionAtCaret", () => {
    it("replaces active mention without duplicating trailing space", () => {
      expect(
        applyMentionReplacement({ text: "hi @al", startIndex: 3, endIndex: 6, user: alice })
      ).toEqual({ nextText: "hi @alice.s ", nextCaret: 12 })

      expect(
        applyMentionReplacement({ text: "hi @al there", startIndex: 3, endIndex: 6, user: alice })
      ).toEqual({ nextText: "hi @alice.s there", nextCaret: 11 })
    })

    it("inserts mention with smart spacing when no active query exists", () => {
      expect(insertMentionAtCaret("hello@al", 8, alice)).toEqual({
        nextText: "hello@al @alice.s ",
        nextCaret: 18,
      })
      expect(insertMentionAtCaret("hello @al", 9, alice)).toEqual({
        nextText: "hello @alice.s ",
        nextCaret: 15,
      })
      expect(insertMentionAtCaret("", 0, bob)).toEqual({
        nextText: "@bobby ",
        nextCaret: 7,
      })
    })
  })

  describe("exception & defect audit (black-box)", () => {
    it("falls back from whitespace-only userName to email or slugified name", () => {
      expect(
        resolveMentionHandle({
          ...bob,
          userName: "   ",
          email: "bobby@example.com",
        })
      ).toBe("bobby")
    })

    it("clamps negative startIndex instead of slicing from the end of the string", () => {
      const result = applyMentionReplacement({
        text: "hello @al",
        startIndex: -1,
        endIndex: 9,
        user: alice,
      })
      expect(result.nextText).toBe("@alice.s ")
    })

    it("skips members with whitespace-only userId", () => {
      const result = resolveChannelMentionableUsers({
        members: [
          {
            userId: "   ",
            role: "member",
            lastReadMessageId: null,
            joinedAtUtc: null,
            displayName: "Ghost",
            email: null,
            avatarUrl: null,
          },
        ],
        currentUserId: "me",
        getUserSummary: () => bob,
      })
      expect(result).toEqual([])
    })
  })
})
