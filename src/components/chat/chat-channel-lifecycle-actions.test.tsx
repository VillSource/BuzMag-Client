// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChannelLifecycleActions } from "@/components/chat/chat-channel-lifecycle-actions"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

const archiveMutate = vi.fn()
const restoreMutate = vi.fn()
const leaveMutate = vi.fn()

vi.mock("@/hooks/use-chat-mutations", () => ({
  useArchiveChatChannelMutation: (onSuccess?: () => void) => ({
    isPending: false,
    mutate: (payload: unknown) => {
      archiveMutate(payload)
      onSuccess?.()
    },
  }),
  useRestoreChatChannelMutation: () => ({
    isPending: false,
    mutate: restoreMutate,
  }),
  useRemoveChatMemberMutation: (onSuccess?: () => void) => ({
    isPending: false,
    mutate: (payload: unknown) => {
      leaveMutate(payload)
      onSuccess?.()
    },
  }),
}))

function makeConversation(
  overrides: Partial<ResolvedChatConversation> = {}
): ResolvedChatConversation {
  return {
    id: "ch-1",
    title: "General",
    isArchived: false,
    ...overrides,
  } as ResolvedChatConversation
}

describe("ChannelLifecycleActions", () => {
  beforeEach(() => {
    archiveMutate.mockClear()
    restoreMutate.mockClear()
    leaveMutate.mockClear()
  })

  afterEach(cleanup)

  it("hides admin actions for non-admins and confirms Leave channel", async () => {
    const user = userEvent.setup()
    const onDone = vi.fn()

    render(
      <ChannelLifecycleActions
        conversation={makeConversation()}
        currentUserId="u-1"
        canAdmin={false}
        onDone={onDone}
      />
    )

    expect(screen.queryByRole("button", { name: "Archive channel" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Restore channel" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Leave channel" }))
    expect(screen.getByRole("alertdialog", { name: "Leave channel?" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Leave" }))
    expect(leaveMutate).toHaveBeenCalledWith({
      path: { id: "ch-1", userId: "u-1" },
    })
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it("confirms Archive channel for admins and calls onDone", async () => {
    const user = userEvent.setup()
    const onDone = vi.fn()

    render(
      <ChannelLifecycleActions
        conversation={makeConversation({ title: "Ops" })}
        currentUserId="u-1"
        canAdmin
        onDone={onDone}
      />
    )

    await user.click(screen.getByRole("button", { name: "Archive channel" }))
    expect(screen.getByRole("alertdialog", { name: "Archive channel?" })).toBeInTheDocument()
    expect(screen.getByText(/Archiving "Ops" will make it read-only/i)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Archive" }))
    expect(archiveMutate).toHaveBeenCalledWith({ path: { id: "ch-1" } })
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it("shows Restore channel when archived and invokes restore mutation directly", async () => {
    const user = userEvent.setup()

    render(
      <ChannelLifecycleActions
        conversation={makeConversation({ isArchived: true })}
        currentUserId=""
        canAdmin
        onDone={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: "Leave channel" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Restore channel" }))
    expect(restoreMutate).toHaveBeenCalledWith({ path: { id: "ch-1" } })
  })
})
