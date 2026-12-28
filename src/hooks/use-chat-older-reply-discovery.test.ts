import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import {
  chatLiveRepliesQueryKey,
  chatOlderReplyDiscoveryQueryKey,
  collectScannedPagesForTarget,
  type ScannedHistoryPage,
} from "@/hooks/use-chat-older-reply-discovery"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

function makeMessage(id: string): NormalizedChatMessage {
  return {
    id,
    channelId: "ch-1",
    senderUserId: "u-1",
    body: `message ${id}`,
    parentMessageId: null,
    isPinned: false,
    isEdited: false,
    isDeleted: false,
    editedAtUtc: null,
    deletedAtUtc: null,
    createdAtUtc: "2026-01-01T00:00:00Z",
    replyCount: 0,
    attachments: [],
    reactions: [],
  }
}

describe("chatLiveRepliesQueryKey and chatOlderReplyDiscoveryQueryKey", () => {
  it("produces distinct scoped tuple keys per channel", () => {
    expect(chatLiveRepliesQueryKey("ch-1")).toEqual(["chat-live-replies", "ch-1"])
    expect(chatOlderReplyDiscoveryQueryKey("ch-1")).toEqual(["chat-older-reply-parents", "ch-1"])
    expect(chatLiveRepliesQueryKey("ch-1")).not.toEqual(chatLiveRepliesQueryKey("ch-2"))
    expect(chatLiveRepliesQueryKey("ch-1")).not.toEqual(chatOlderReplyDiscoveryQueryKey("ch-1"))
  })
})

describe("collectScannedPagesForTarget", () => {
  const pages: ScannedHistoryPage[] = [
    { items: [makeMessage("m-10"), makeMessage("m-11")], hasMore: true },
    { items: [makeMessage("m-20"), makeMessage("m-21")], hasMore: true },
    { items: [makeMessage("m-30")], hasMore: false },
  ]

  it("returns null for empty pages or missing target ID", () => {
    expect(collectScannedPagesForTarget([], "m-10")).toBeNull()
    expect(collectScannedPagesForTarget(pages, "m-missing")).toBeNull()
    expect(collectScannedPagesForTarget(pages, "")).toBeNull()
  })

  it("returns only the first page when target is in page 0", () => {
    const result = collectScannedPagesForTarget(pages, "m-11")
    expect(result?.hasMore).toBe(true)
    expect(result?.items.map((m) => m.id)).toEqual(["m-10", "m-11"])
  })

  it("collects pages 0 through the matching page inclusive and uses matching page hasMore", () => {
    const result = collectScannedPagesForTarget(pages, "m-30")
    expect(result?.hasMore).toBe(false)
    expect(result?.items.map((m) => m.id)).toEqual(["m-10", "m-11", "m-20", "m-21", "m-30"])
  })

  it("uses exact ID equality and does not match substrings", () => {
    expect(collectScannedPagesForTarget(pages, "m-1")).toBeNull()
    expect(collectScannedPagesForTarget(pages, "M-10")).toBeNull()
  })

  it("stops at the first page when duplicate message IDs span multiple pages", () => {
    const duplicated: ScannedHistoryPage[] = [
      { items: [makeMessage("dup")], hasMore: true },
      { items: [makeMessage("dup"), makeMessage("later")], hasMore: false },
    ]
    const result = collectScannedPagesForTarget(duplicated, "dup")
    expect(result?.hasMore).toBe(true)
    expect(result?.items.map((m) => m.id)).toEqual(["dup"])
  })

  it("does not mutate the input pages array", () => {
    const snapshot = pages.map((p) => ({
      hasMore: p.hasMore,
      ids: p.items.map((m) => m.id),
    }))
    collectScannedPagesForTarget(pages, "m-21")
    expect(pages.map((p) => ({ hasMore: p.hasMore, ids: p.items.map((m) => m.id) }))).toEqual(
      snapshot
    )
  })
})
