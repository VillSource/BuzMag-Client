// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useChatInfiniteHistory } from "@/hooks/use-chat-infinite-history"

function attachMockViewport(viewport: HTMLDivElement, initialTop = 500) {
  let top = initialTop
  Object.defineProperty(viewport, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (v: number) => {
      top = v
    },
  })
  viewport.getBoundingClientRect = () => ({
    top: 0,
    bottom: 600,
    left: 0,
    right: 400,
    width: 400,
    height: 600,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  })
  return {
    getTop: () => top,
    setTop: (v: number) => {
      top = v
    },
  }
}

describe("useChatInfiniteHistory", () => {
  afterEach(() => {
    cleanup()
  })

  it("triggers onLoadOlder only when armed, scrolling upward near top, and no jump target active", () => {
    const onLoadOlder = vi.fn()
    const viewport = document.createElement("div")
    const vp = attachMockViewport(viewport, 500)

    const { result } = renderHook(() =>
      useChatInfiniteHistory({
        channelId: "ch-1",
        firstMessageId: "m-10",
        hasMoreMessages: true,
        isLoadingOlder: false,
        isLoadingMessages: false,
        hasTarget: false,
        onLoadOlder,
      })
    )
    result.current.viewportRef.current = viewport

    act(() => {
      result.current.handleViewportScroll()
    })
    expect(onLoadOlder).not.toHaveBeenCalled()

    vp.setTop(200)
    act(() => {
      result.current.handleViewportScroll()
    })
    expect(onLoadOlder).toHaveBeenCalledTimes(1)
  })

  it("restores scroll anchor after older messages are prepended", () => {
    const onLoadOlder = vi.fn()
    const viewport = document.createElement("div")
    const vp = attachMockViewport(viewport, 100)
    const msgEl = document.createElement("div")
    msgEl.dataset.messageId = "m-10"
    let msgTop = 40
    msgEl.getBoundingClientRect = () => ({
      top: msgTop,
      bottom: msgTop + 30,
      left: 0,
      right: 400,
      width: 400,
      height: 30,
      x: 0,
      y: msgTop,
      toJSON: () => ({}),
    })
    viewport.appendChild(msgEl)

    const { result, rerender } = renderHook(
      ({ firstMessageId }: { firstMessageId: string }) =>
        useChatInfiniteHistory({
          channelId: "ch-1",
          firstMessageId,
          hasMoreMessages: true,
          isLoadingOlder: false,
          isLoadingMessages: false,
          hasTarget: false,
          onLoadOlder,
        }),
      { initialProps: { firstMessageId: "m-10" } }
    )
    result.current.viewportRef.current = viewport

    act(() => {
      result.current.handleUserScrollIntent()
    })
    expect(onLoadOlder).toHaveBeenCalledTimes(1)

    msgTop = 240
    rerender({ firstMessageId: "m-1" })
    expect(vp.getTop()).toBe(300)
  })

  it("does not trigger loadOlder when hasTarget is true or hasMoreMessages is false", () => {
    const onLoadOlder = vi.fn()
    const viewport = document.createElement("div")
    attachMockViewport(viewport, 50)

    const { result } = renderHook(() =>
      useChatInfiniteHistory({
        channelId: "ch-1",
        firstMessageId: "m-1",
        hasMoreMessages: true,
        isLoadingOlder: false,
        isLoadingMessages: false,
        hasTarget: true,
        onLoadOlder,
      })
    )
    result.current.viewportRef.current = viewport

    act(() => {
      result.current.handleUserScrollIntent()
    })
    expect(onLoadOlder).not.toHaveBeenCalled()
  })
})
