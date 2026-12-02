import * as React from "react"

const TOP_PREFETCH_THRESHOLD_PX = 320

interface ScrollAnchorSnapshot {
  messageId: string
  offsetTop: number
}

function captureTopVisibleAnchor(
  viewport: HTMLElement
): ScrollAnchorSnapshot | null {
  const viewportRect = viewport.getBoundingClientRect()
  const items = viewport.querySelectorAll<HTMLElement>("[data-message-id]")
  for (const item of items) {
    const id = item.dataset.messageId
    if (!id) {
      continue
    }
    const rect = item.getBoundingClientRect()
    if (rect.bottom > viewportRect.top + 1) {
      return {
        messageId: id,
        offsetTop: rect.top - viewportRect.top,
      }
    }
  }
  return null
}

function restoreScrollAnchor(
  viewport: HTMLElement,
  anchor: ScrollAnchorSnapshot
) {
  const escapedId =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(anchor.messageId)
      : anchor.messageId
  const el = viewport.querySelector<HTMLElement>(
    `[data-message-id="${escapedId}"]`
  )
  if (!el) {
    return
  }
  const currentOffset =
    el.getBoundingClientRect().top - viewport.getBoundingClientRect().top
  const delta = currentOffset - anchor.offsetTop
  if (Math.abs(delta) > 0.5) {
    viewport.scrollTop += delta
  }
}

function shouldTriggerTopPrefetch(options: {
  armed: boolean
  hasTarget: boolean
  prevTop: number | null
  currentTop: number
}): boolean {
  const { armed, hasTarget, prevTop, currentTop } = options
  if (!armed || hasTarget || currentTop > TOP_PREFETCH_THRESHOLD_PX) {
    return false
  }
  return prevTop === null || currentTop < prevTop
}

export interface UseChatInfiniteHistoryOptions {
  channelId: string
  firstMessageId: string | undefined
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  isLoadingMessages: boolean
  hasTarget: boolean
  onLoadOlder: () => void
}

export function useChatInfiniteHistory(options: UseChatInfiniteHistoryOptions) {
  const {
    channelId,
    firstMessageId,
    hasMoreMessages,
    isLoadingOlder,
    isLoadingMessages,
    hasTarget,
    onLoadOlder,
  } = options

  const viewportRef = React.useRef<HTMLDivElement | null>(null)
  const armedRef = React.useRef(false)
  const lastScrollTopRef = React.useRef<number | null>(null)
  const pendingAnchorRef = React.useRef<ScrollAnchorSnapshot | null>(null)
  const prevFirstIdRef = React.useRef<string | undefined>(firstMessageId)
  const prevChannelIdRef = React.useRef(channelId)

  React.useEffect(() => {
    armedRef.current = false
    lastScrollTopRef.current = null
    pendingAnchorRef.current = null
    prevFirstIdRef.current = undefined
    prevChannelIdRef.current = channelId
  }, [channelId])

  const triggerLoadOlder = React.useCallback(() => {
    const viewport = viewportRef.current
    if (!viewport || !hasMoreMessages || isLoadingOlder || isLoadingMessages) {
      return
    }
    pendingAnchorRef.current = captureTopVisibleAnchor(viewport)
    onLoadOlder()
  }, [hasMoreMessages, isLoadingMessages, isLoadingOlder, onLoadOlder])

  React.useLayoutEffect(() => {
    const viewport = viewportRef.current
    const prevFirstId = prevFirstIdRef.current
    prevFirstIdRef.current = firstMessageId
    if (
      !viewport ||
      prevChannelIdRef.current !== channelId ||
      !prevFirstId ||
      !firstMessageId ||
      prevFirstId === firstMessageId
    ) {
      return
    }
    const anchor = pendingAnchorRef.current
    pendingAnchorRef.current = null
    if (anchor) {
      restoreScrollAnchor(viewport, anchor)
      lastScrollTopRef.current = viewport.scrollTop
    }
  }, [channelId, firstMessageId])

  const prevIsLoadingOlderRef = React.useRef(isLoadingOlder)
  React.useEffect(() => {
    if (prevIsLoadingOlderRef.current && !isLoadingOlder) {
      pendingAnchorRef.current = null
    }
    prevIsLoadingOlderRef.current = isLoadingOlder
  }, [isLoadingOlder])

  const handleViewportScroll = React.useCallback(() => {
    const viewport = viewportRef.current
    if (!viewport) {
      return
    }
    const currentTop = viewport.scrollTop
    const prevTop = lastScrollTopRef.current
    lastScrollTopRef.current = currentTop
    if (isLoadingOlder) {
      pendingAnchorRef.current = captureTopVisibleAnchor(viewport)
      return
    }
    if (
      currentTop > TOP_PREFETCH_THRESHOLD_PX ||
      (prevTop !== null && currentTop < prevTop)
    ) {
      armedRef.current = true
    }
    if (shouldTriggerTopPrefetch({ armed: armedRef.current, hasTarget, prevTop, currentTop })) {
      triggerLoadOlder()
    }
  }, [hasTarget, isLoadingOlder, triggerLoadOlder])

  const handleUserScrollIntent = React.useCallback(() => {
    armedRef.current = true
    const viewport = viewportRef.current
    if (viewport && !hasTarget && viewport.scrollTop <= TOP_PREFETCH_THRESHOLD_PX) {
      triggerLoadOlder()
    }
  }, [hasTarget, triggerLoadOlder])

  return {
    viewportRef,
    handleViewportScroll,
    handleUserScrollIntent,
    triggerLoadOlder,
  }
}
