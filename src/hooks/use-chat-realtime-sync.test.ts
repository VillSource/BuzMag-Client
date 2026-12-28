// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { listMyChannelsQueryKey } from "@/api/generated/hooks/chat/useListMyChannels"
import { CHAT_CHANNELS_PAGE_QUERY } from "@/hooks/use-chat-queries"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useAppHubEventHandlersMock,
  invalidateChannelsMock,
  applyChannelReadMock,
  applyMemberReadMock,
  applyMsgCreatedMock,
  applyMsgUpdatedMock,
  applyMsgDeletedMock,
  applyReactionMock,
} = vi.hoisted(() => ({
  useAppHubEventHandlersMock: vi.fn(),
  invalidateChannelsMock: vi.fn(),
  applyChannelReadMock: vi.fn(),
  applyMemberReadMock: vi.fn(),
  applyMsgCreatedMock: vi.fn(),
  applyMsgUpdatedMock: vi.fn(),
  applyMsgDeletedMock: vi.fn(),
  applyReactionMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/lib/realtime", () => ({ useAppHubEventHandlers: useAppHubEventHandlersMock }))
vi.mock("@/hooks/use-chat-channel-mutations", () => ({
  invalidateChannelsCache: invalidateChannelsMock,
}))
vi.mock("@/lib/chat/chat-cache-updaters", () => ({
  applyChannelReadToCache: applyChannelReadMock,
  applyChannelMemberReadToCache: applyMemberReadMock,
  applyMessageCreatedToCache: applyMsgCreatedMock,
  applyMessageUpdatedToCache: applyMsgUpdatedMock,
  applyMessageDeletedToCache: applyMsgDeletedMock,
  applyReactionChangedToCache: applyReactionMock,
}))

import { useChatRealtimeSync } from "@/hooks/use-chat-realtime-sync"

describe("useChatRealtimeSync", () => {
  beforeEach(() => {
    useAppHubEventHandlersMock.mockReset()
    invalidateChannelsMock.mockReset()
    applyChannelReadMock.mockReset()
    applyMemberReadMock.mockReset()
    applyMsgCreatedMock.mockReset()
    applyMsgUpdatedMock.mockReset()
    applyMsgDeletedMock.mockReset()
    applyReactionMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("routes all realtime chat events to cache updaters and calls onRemovedFromActiveChannel when removed", () => {
    const qc = createTestQueryClient()
    const listKey = listMyChannelsQueryKey({ query: CHAT_CHANNELS_PAGE_QUERY })
    qc.setQueryData(listKey, [
      { id: "ch-1", name: "General" },
      { id: "ch-2", name: "Random" },
    ])
    const onRemoved = vi.fn()

    renderHook(
      () =>
        useChatRealtimeSync({
          currentUserId: "u-1",
          activeChannelId: "ch-1",
          onRemovedFromActiveChannel: onRemoved,
        }),
      { wrapper: createQueryWrapper(qc) }
    )

    const handlers = useAppHubEventHandlersMock.mock.calls[0][0] as Record<
      string,
      (payload: unknown) => void
    >

    act(() => {
      handlers.ChatChannelAdded({ channelId: "ch-3" })
      handlers.ChatChannelMemberAdded({ channelId: "ch-1" })
      handlers.ChatChannelRemoved({ channelId: "ch-1" })
      handlers.ChatChannelMemberRemoved({ channelId: "ch-1", userId: "u-1" })
      handlers.ChatChannelMemberRemoved({ channelId: "ch-1", userId: "u-2" })
      handlers.ChatChannelRead({ channelId: "ch-2" })
      handlers.ChatChannelMemberRead({ channelId: "ch-2" })
      handlers.ChatMessageCreated({ id: "m1" })
      handlers.ChatMessageEdited({ id: "m1" })
      handlers.ChatMessagePinned({ id: "m1" })
      handlers.ChatMessageUnpinned({ id: "m1" })
      handlers.ChatMessageDeleted({ id: "m1" })
      handlers.ChatReactionChanged({ id: "m1" })
    })

    expect(qc.getQueryData<Array<{ id: string }>>(listKey)).toEqual([
      expect.objectContaining({ id: "ch-2" }),
    ])
    expect(onRemoved).toHaveBeenCalledTimes(2)
    expect(applyChannelReadMock).toHaveBeenCalledTimes(1)
    expect(applyMemberReadMock).toHaveBeenCalledTimes(1)
    expect(applyMsgCreatedMock).toHaveBeenCalledWith({
      queryClient: qc,
      dto: { id: "m1" },
      currentUserId: "u-1",
      activeChannelId: "ch-1",
    })
    expect(applyMsgUpdatedMock).toHaveBeenCalledTimes(3)
    expect(applyMsgDeletedMock).toHaveBeenCalledTimes(1)
    expect(applyReactionMock).toHaveBeenCalledTimes(1)
  })
})
