// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { usePendingConversationSwitch } from "@/hooks/use-chat-workspace-switch"

describe("usePendingConversationSwitch", () => {
  afterEach(() => {
    cleanup()
  })

  it("tracks optimistic conversation switch until route conversationId catches up", () => {
    const { result, rerender } = renderHook(
      ({ id }: { id: string | undefined }) => usePendingConversationSwitch(id),
      { initialProps: { id: "ch-1" as string | undefined } }
    )

    expect(result.current.isSwitchingConversation).toBe(false)
    expect(result.current.effectiveConversationId).toBe("ch-1")

    act(() => {
      result.current.startSwitch("ch-2")
    })
    expect(result.current.isSwitchingConversation).toBe(true)
    expect(result.current.pendingConversationId).toBe("ch-2")
    expect(result.current.effectiveConversationId).toBe("ch-2")

    rerender({ id: "ch-2" })
    expect(result.current.isSwitchingConversation).toBe(false)
    expect(result.current.pendingConversationId).toBeNull()
    expect(result.current.effectiveConversationId).toBe("ch-2")
  })

  it("clears switch when switching to current conversation or calling clearSwitch", () => {
    const { result } = renderHook(() => usePendingConversationSwitch("ch-1"))

    act(() => {
      result.current.startSwitch("ch-2")
    })
    expect(result.current.isSwitchingConversation).toBe(true)

    act(() => {
      result.current.startSwitch("ch-1")
    })
    expect(result.current.isSwitchingConversation).toBe(false)

    act(() => {
      result.current.startSwitch("ch-3")
      result.current.clearSwitch()
    })
    expect(result.current.effectiveConversationId).toBe("ch-1")
  })
})
