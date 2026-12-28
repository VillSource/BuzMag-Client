// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatWorkspaceContainer } from "@/components/chat/containers/chat-workspace-container"
import type { ChatWorkspaceState } from "@/hooks/use-chat-workspace"

const useChatWorkspaceMock = vi.fn<() => ChatWorkspaceState>()
const useIsMobileMock = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => useIsMobileMock(),
}))

vi.mock("@/components/shell/shell-chrome-context", () => ({
  useImmersiveMobileShell: vi.fn(),
}))

vi.mock("@/hooks/use-chat-workspace", () => ({
  useChatWorkspace: () => useChatWorkspaceMock(),
}))

vi.mock("@/components/chat/chat-conversation-list", () => ({
  ChatConversationList: () => <div data-testid="sidebar">Sidebar</div>,
}))

vi.mock("@/components/chat/chat-thread-view", () => ({
  ChatThreadView: () => <div data-testid="thread-view">Thread View</div>,
}))

vi.mock("@/components/chat/chat-create-channel-dialog", () => ({
  ChatCreateChannelDialog: () => null,
}))
vi.mock("@/components/chat/chat-new-dm-dialog", () => ({ ChatNewDmDialog: () => null }))
vi.mock("@/components/chat/chat-discover-channels-dialog", () => ({
  ChatDiscoverChannelsDialog: () => null,
}))
vi.mock("@/components/chat/chat-search-dialog", () => ({ ChatSearchDialog: () => null }))
vi.mock("@/components/chat/chat-pinned-sheet", () => ({ ChatPinnedSheet: () => null }))
vi.mock("@/components/chat/chat-channel-details-sheet", () => ({
  ChatChannelDetailsSheet: () => null,
}))

function makeWorkspace(overrides: Partial<ChatWorkspaceState> = {}): ChatWorkspaceState {
  return {
    isLoadingChannels: false,
    isChannelsError: false,
    refetchChannels: vi.fn(),
    conversations: [],
    effectiveConversationId: undefined,
    activeConversation: undefined,
    isLoadingDetail: false,
    isDetailError: false,
    refetchDetail: vi.fn(),
    isSwitchingConversation: false,
    typingChannelIds: new Set<string>(),
    typingLabel: null,
    highlightedMessageId: undefined,
    urlJumpNonce: 0,
    clearUrlMessageId: vi.fn(),
    selectConversation: vi.fn(),
    handleBackToList: vi.fn(),
    sendChannelMessage: vi.fn(),
    toggleReaction: vi.fn(),
    editMessage: vi.fn(),
    deleteMessage: vi.fn(),
    togglePin: vi.fn(),
    restoreChannel: vi.fn(),
    isSending: false,
    isEditingMessage: false,
    isDeletingMessage: false,
    isRestoring: false,
    isPinning: false,
    typing: { notifyTyping: vi.fn() },
    directory: {
      users: [],
      currentUserId: "u1",
      isLoadingUsers: false,
      isUsersError: false,
      refetchUsers: vi.fn(),
      getUserSummary: (id: string) => ({ id, name: id, initials: "U", online: false }),
    },
    dialogs: {
      createOpen: false,
      setCreateOpen: vi.fn(),
      dmOpen: false,
      setDmOpen: vi.fn(),
      discoverOpen: false,
      setDiscoverOpen: vi.fn(),
      searchOpen: false,
      setSearchOpen: vi.fn(),
      pinnedOpen: false,
      setPinnedOpen: vi.fn(),
      detailsOpen: false,
      setDetailsOpen: vi.fn(),
    },
    thread: {
      messages: [],
      messagesById: new Map(),
      replyParentsById: new Map(),
      hasMore: false,
      isLoadingOlder: false,
      olderLoadError: false,
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
      loadOlderMessages: vi.fn(),
    },
    ...overrides,
  } as unknown as ChatWorkspaceState
}

class ResizeObserverMock {
  observe() {
    // noop for jsdom
  }
  unobserve() {
    // noop for jsdom
  }
  disconnect() {
    // noop for jsdom
  }
}

describe("ChatWorkspaceContainer", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", ResizeObserverMock)
    useIsMobileMock.mockReturnValue(false)
    useChatWorkspaceMock.mockReset()
  })

  afterEach(cleanup)

  it("renders workspace skeleton while channels are loading", () => {
    useChatWorkspaceMock.mockReturnValue(makeWorkspace({ isLoadingChannels: true }))
    render(<ChatWorkspaceContainer />)
    expect(screen.getByRole("status", { name: "Loading chats" })).toBeInTheDocument()
  })

  it("renders empty thread state on desktop when no conversation is selected", () => {
    useChatWorkspaceMock.mockReturnValue(makeWorkspace())
    render(<ChatWorkspaceContainer />)
    expect(screen.getByTestId("sidebar")).toBeInTheDocument()
    expect(screen.getByText("Select a conversation")).toBeInTheDocument()
  })

  it("renders Conversation unavailable state when conversationId fails to resolve", () => {
    useChatWorkspaceMock.mockReturnValue(makeWorkspace({ isDetailError: true }))
    render(<ChatWorkspaceContainer conversationId="missing-ch" />)
    expect(screen.getByText("Conversation unavailable")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument()
  })

  it("shows thread view and hides sidebar on mobile when a conversation is active", () => {
    useIsMobileMock.mockReturnValue(true)
    useChatWorkspaceMock.mockReturnValue(
      makeWorkspace({
        effectiveConversationId: "c1",
        activeConversation: {
          id: "c1",
          raw: { members: [] },
        } as unknown as ChatWorkspaceState["activeConversation"],
      })
    )

    render(<ChatWorkspaceContainer conversationId="c1" />)
    expect(screen.getByTestId("thread-view")).toBeInTheDocument()
    expect(screen.getByTestId("sidebar").parentElement).toHaveClass("hidden")
  })
})
