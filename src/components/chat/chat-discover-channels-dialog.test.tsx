// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatDiscoverChannelsDialog } from "@/components/chat/chat-discover-channels-dialog"
import type { NormalizedChatChannel } from "@/lib/chat/chat-types"

const refetchMock = vi.fn()
const joinMutateMock = vi.fn()
let queryState = {
  data: [] as NormalizedChatChannel[],
  isLoading: false,
  isFetching: false,
  isError: false,
}

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-chat-queries", () => ({
  useDiscoverChannelsQuery: () => ({
    ...queryState,
    refetch: refetchMock,
  }),
}))

vi.mock("@/hooks/use-chat-mutations", () => ({
  useAddChatMembersMutation: (onSuccess?: (channelId: string) => void) => ({
    isPending: false,
    mutate: (payload: { path: { id: string } }, options?: { onSettled?: () => void }) => {
      joinMutateMock(payload)
      onSuccess?.(payload.path.id)
      options?.onSettled?.()
    },
  }),
}))

describe("ChatDiscoverChannelsDialog", () => {
  beforeEach(() => {
    refetchMock.mockClear()
    joinMutateMock.mockClear()
    queryState = {
      data: [],
      isLoading: false,
      isFetching: false,
      isError: false,
    }
  })

  afterEach(cleanup)

  it("renders loading, error with retry, and empty states", async () => {
    const user = userEvent.setup()

    queryState = { data: [], isLoading: true, isFetching: true, isError: false }
    const { rerender } = render(
      <ChatDiscoverChannelsDialog
        open
        onOpenChange={vi.fn()}
        currentUserId="u-1"
        onJoinedChannel={vi.fn()}
      />
    )
    expect(screen.getByText("Loading channels...")).toBeInTheDocument()

    queryState = { data: [], isLoading: false, isFetching: false, isError: true }
    rerender(
      <ChatDiscoverChannelsDialog
        open
        onOpenChange={vi.fn()}
        currentUserId="u-1"
        onJoinedChannel={vi.fn()}
      />
    )
    expect(screen.getByText("Unable to load channels")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetchMock).toHaveBeenCalledTimes(1)

    queryState = { data: [], isLoading: false, isFetching: false, isError: false }
    rerender(
      <ChatDiscoverChannelsDialog
        open
        onOpenChange={vi.fn()}
        currentUserId="u-1"
        onJoinedChannel={vi.fn()}
      />
    )
    expect(screen.getByText("No new public channels")).toBeInTheDocument()
  })

  it("renders channel rows and joins a channel on click", async () => {
    const user = userEvent.setup()
    const onJoinedChannel = vi.fn()
    const onOpenChange = vi.fn()

    queryState = {
      data: [
        {
          id: "ch-open",
          name: "announcements",
          description: "Company news",
          memberCount: 12,
        } as NormalizedChatChannel,
      ],
      isLoading: false,
      isFetching: false,
      isError: false,
    }

    render(
      <ChatDiscoverChannelsDialog
        open
        onOpenChange={onOpenChange}
        currentUserId="u-1"
        onJoinedChannel={onJoinedChannel}
      />
    )

    expect(screen.getByText("announcements")).toBeInTheDocument()
    expect(screen.getByText("Company news")).toBeInTheDocument()
    expect(screen.getByText("12")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Join" }))
    expect(joinMutateMock).toHaveBeenCalledWith({
      path: { id: "ch-open" },
      body: { userIds: ["u-1"] },
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onJoinedChannel).toHaveBeenCalledWith("ch-open")
  })

  it("disables Join when currentUserId is empty", () => {
    queryState = {
      data: [
        {
          id: "ch-open",
          name: "general",
          description: null,
          memberCount: 1,
        } as NormalizedChatChannel,
      ],
      isLoading: false,
      isFetching: false,
      isError: false,
    }

    render(
      <ChatDiscoverChannelsDialog
        open
        onOpenChange={vi.fn()}
        currentUserId=""
        onJoinedChannel={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Join" })).toBeDisabled()
  })
})
