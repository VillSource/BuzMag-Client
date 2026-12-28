// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  navigateMock,
  historyPushMock,
  historyReplaceMock,
  markReadMutateMock,
  useMyChannelsQueryMock,
  useChannelDetailQueryMock,
  useChannelMessagesThreadMock,
  useTenantUsersDirectoryMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  historyPushMock: vi.fn(),
  historyReplaceMock: vi.fn(),
  markReadMutateMock: vi.fn(),
  useMyChannelsQueryMock: vi.fn(),
  useChannelDetailQueryMock: vi.fn(),
  useChannelMessagesThreadMock: vi.fn(),
  useTenantUsersDirectoryMock: vi.fn(),
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
  useRouter: () => ({ history: { push: historyPushMock, replace: historyReplaceMock } }),
}))
vi.mock("@/hooks/use-chat-mutations", () => ({
  useMarkChatChannelReadMutation: () => ({ mutate: markReadMutateMock }),
}))
vi.mock("@/hooks/use-chat-workspace-actions", () => ({
  useActiveChannelActions: () => ({
    isSending: false,
    sendChannelMessage: vi.fn(),
  }),
}))
vi.mock("@/hooks/use-chat-queries", () => ({
  useMyChannelsQuery: useMyChannelsQueryMock,
  useChannelDetailQuery: useChannelDetailQueryMock,
  useChannelMessagesThread: useChannelMessagesThreadMock,
}))
vi.mock("@/hooks/use-chat-users", () => ({
  useTenantUsersDirectory: useTenantUsersDirectoryMock,
}))
vi.mock("@/lib/realtime", () => ({
  useAllTypingByChannel: () => ({ "ch-1": ["u2"], "ch-2": [] }),
  useChannelRealtimeRoom: vi.fn(),
  useChannelTyping: () => ({ typingUserIds: ["u2"] }),
}))

import { useChatWorkspace } from "@/hooks/use-chat-workspace"

describe("useChatWorkspace", () => {
  beforeEach(() => {
    navigateMock.mockReset()
    historyPushMock.mockReset()
    historyReplaceMock.mockReset()
    markReadMutateMock.mockReset()
    useMyChannelsQueryMock.mockReturnValue({
      data: [
        {
          id: "ch-1",
          name: "General",
          kind: "Group",
          unreadCount: 2,
          lastReadMessageId: "m-1",
          members: [{ userId: "u1" }, { userId: "u2" }],
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    useChannelDetailQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    useChannelMessagesThreadMock.mockReturnValue({
      messages: [{ id: "m-2" }],
    })
    useTenantUsersDirectoryMock.mockReturnValue({
      currentUserId: "u1",
      getUserSummary: (uid: string) => ({
        id: uid,
        name: uid === "u2" ? "Alan" : "Ada",
        initials: "AA",
        online: true,
        userName: null,
        email: null,
        avatarUrl: null,
      }),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("auto-marks channel read, computes typing labels, and handles conversation navigation", () => {
    const { result } = renderHook(() =>
      useChatWorkspace({ conversationId: "ch-1", highlightedMessageId: "m-2" })
    )

    expect(result.current.activeConversation?.id).toBe("ch-1")
    expect(result.current.typingChannelIds.has("ch-1")).toBe(true)
    expect(result.current.typingChannelIds.has("ch-2")).toBe(false)
    expect(result.current.typingLabel).toContain("Alan")
    expect(markReadMutateMock).toHaveBeenCalledWith(
      { path: { id: "ch-1" }, body: { messageId: "m-2" } },
      expect.any(Object)
    )

    act(() => {
      result.current.selectConversation("ch-2")
      result.current.selectConversation("ch-2", "m-9")
      result.current.clearUrlMessageId()
      result.current.handleBackToList()
    })

    expect(navigateMock).toHaveBeenNthCalledWith(1, {
      to: "/chat/$conversationId",
      params: { conversationId: "ch-2" },
    })
    expect(historyPushMock).toHaveBeenCalledWith("/chat/ch-2?messageId=m-9")
    expect(historyReplaceMock).toHaveBeenCalledWith("/chat/ch-1")
    expect(navigateMock).toHaveBeenNthCalledWith(2, { to: "/chat" })
  })
})
