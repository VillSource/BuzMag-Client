// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  buildSeenCountMap,
  groupMessagesByDateAndBurst,
  useAutoLoadOlderForTarget,
  useJumpToMessageState,
} from "@/lib/chat/chat-thread-grouping"
import type { NormalizedChannelMember, NormalizedChatMessage } from "@/lib/chat/chat-types"

const toastAddMock = vi.hoisted(() => vi.fn())

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAddMock },
}))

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

describe("useJumpToMessageState (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("initializes from urlMessageId, highlights loaded message, and clears after 2.4s", () => {
    vi.useFakeTimers()
    const onClearUrlMessageId = vi.fn()
    const messagesById = new Map<string, NormalizedChatMessage>([["m-1", makeMsg({ id: "m-1" })]])

    const { result } = renderHook(() =>
      useJumpToMessageState({
        urlMessageId: "m-1",
        urlJumpNonce: 1,
        messagesById,
        hasMoreMessages: false,
        isLoadingOlder: false,
        isLoadingMessages: false,
        onClearUrlMessageId,
      })
    )

    expect(result.current.activeTargetId).toBe("m-1")
    expect(result.current.targetNonce).toBe(1)

    act(() => {
      vi.advanceTimersByTime(2_399)
    })
    expect(result.current.activeTargetId).toBe("m-1")
    expect(onClearUrlMessageId).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.activeTargetId).toBeUndefined()
    expect(onClearUrlMessageId).toHaveBeenCalledTimes(1)
  })

  it("clears missing target after 1.2s when no more messages are loading", () => {
    vi.useFakeTimers()
    const onClearUrlMessageId = vi.fn()

    const { result } = renderHook(() =>
      useJumpToMessageState({
        urlMessageId: "missing-id",
        messagesById: new Map(),
        hasMoreMessages: false,
        isLoadingOlder: false,
        isLoadingMessages: false,
        onClearUrlMessageId,
      })
    )

    act(() => {
      vi.advanceTimersByTime(1_200)
    })
    expect(result.current.activeTargetId).toBeUndefined()
    expect(onClearUrlMessageId).toHaveBeenCalledTimes(1)
  })

  it("keeps missing target until 30s safety timeout while more history exists", () => {
    vi.useFakeTimers()
    const { result } = renderHook(() =>
      useJumpToMessageState({
        urlMessageId: "deep-id",
        messagesById: new Map(),
        hasMoreMessages: true,
        isLoadingOlder: false,
        isLoadingMessages: false,
      })
    )

    act(() => {
      vi.advanceTimersByTime(29_999)
    })
    expect(result.current.activeTargetId).toBe("deep-id")

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.activeTargetId).toBeUndefined()
  })

  it("jumpToMessage increments nonce and reacts to urlJumpNonce changes", () => {
    const { result, rerender } = renderHook(
      ({ urlMessageId, urlJumpNonce }) =>
        useJumpToMessageState({
          urlMessageId,
          urlJumpNonce,
          messagesById: new Map(),
          hasMoreMessages: true,
          isLoadingOlder: false,
          isLoadingMessages: false,
        }),
      { initialProps: { urlMessageId: "m-1" as string | undefined, urlJumpNonce: 0 } }
    )

    expect(result.current.targetNonce).toBe(1)

    rerender({ urlMessageId: "m-1", urlJumpNonce: 0 })
    expect(result.current.targetNonce).toBe(1)

    rerender({ urlMessageId: "m-1", urlJumpNonce: 2 })
    expect(result.current.targetNonce).toBe(2)

    act(() => {
      result.current.jumpToMessage("m-2")
    })
    expect(result.current.activeTargetId).toBe("m-2")
    expect(result.current.targetNonce).toBe(3)
  })
})

describe("useAutoLoadOlderForTarget (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("requests older messages when target is absent and stops when loaded", () => {
    const onLoadOlder = vi.fn()
    const { result, rerender } = renderHook(
      ({ isTargetPresent }) =>
        useAutoLoadOlderForTarget({
          targetMessageId: "old-msg",
          isTargetPresent,
          hasMoreMessages: true,
          isLoadingOlder: false,
          isLoadingMessages: false,
          onLoadOlder,
        }),
      { initialProps: { isTargetPresent: false } }
    )

    expect(onLoadOlder).toHaveBeenCalledTimes(1)
    expect(onLoadOlder).toHaveBeenCalledWith("old-msg")
    expect(result.current).toBe(false)

    rerender({ isTargetPresent: true })
    expect(onLoadOlder).toHaveBeenCalledTimes(1)
  })

  it("shows info toast once and reports exhausted when no more messages remain", async () => {
    const onLoadOlder = vi.fn()
    const { result, rerender } = renderHook(
      ({ hasMoreMessages }) =>
        useAutoLoadOlderForTarget({
          targetMessageId: "missing-msg",
          isTargetPresent: false,
          hasMoreMessages,
          isLoadingOlder: false,
          isLoadingMessages: false,
          onLoadOlder,
        }),
      { initialProps: { hasMoreMessages: false } }
    )

    expect(result.current).toBe(true)
    expect(onLoadOlder).not.toHaveBeenCalled()
    expect(toastAddMock).toHaveBeenCalledTimes(1)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "info",
        title: "Message not found in recent history",
      })
    )

    await act(async () => {
      await Promise.resolve()
    })

    rerender({ hasMoreMessages: false })
    expect(toastAddMock).toHaveBeenCalledTimes(1)
  })

  it("stops and reports exhausted on olderLoadError without calling onLoadOlder", () => {
    const onLoadOlder = vi.fn()
    const { result } = renderHook(() =>
      useAutoLoadOlderForTarget({
        targetMessageId: "err-msg",
        isTargetPresent: false,
        hasMoreMessages: true,
        isLoadingOlder: false,
        isLoadingMessages: false,
        olderLoadError: true,
        onLoadOlder,
      })
    )

    expect(result.current).toBe(true)
    expect(onLoadOlder).not.toHaveBeenCalled()
    expect(toastAddMock).toHaveBeenCalledTimes(1)
  })
})
