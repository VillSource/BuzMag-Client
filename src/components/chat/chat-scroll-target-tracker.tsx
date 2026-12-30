import * as React from "react"
import { useMessageScroller } from "@/components/ui/message-scroller"

export function AutoScrollAndTargetTracker({
  latestMessageId,
  latestMessageAuthorId,
  currentUserId,
  targetMessageId,
  targetNonce = 0,
  isTargetPresent,
}: Readonly<{
  latestMessageId: string | undefined
  latestMessageAuthorId?: string
  currentUserId?: string
  targetMessageId: string | undefined
  targetNonce?: number
  isTargetPresent: boolean
}>) {
  const { scrollToEnd, scrollToMessage } = useMessageScroller()
  const prevLatestRef = React.useRef(latestMessageId)
  const scrolledKeyRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!targetMessageId || !isTargetPresent) {
      return
    }
    const targetKey = `${targetMessageId}:${targetNonce}`
    if (scrolledKeyRef.current === targetKey) {
      return
    }
    scrolledKeyRef.current = targetKey

    const behavior: ScrollBehavior = targetNonce > 0 ? "smooth" : "auto"
    const rafId = window.requestAnimationFrame(() => {
      const ok = scrollToMessage(targetMessageId, {
        align: "center",
        behavior,
      })
      if (!ok) {
        document
          .getElementById(`chat-msg-${targetMessageId}`)
          ?.scrollIntoView({ behavior, block: "center" })
      }
    })
    const settleTimer = window.setTimeout(() => {
      const ok = scrollToMessage(targetMessageId, {
        align: "center",
        behavior: "smooth",
      })
      if (!ok) {
        document
          .getElementById(`chat-msg-${targetMessageId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" })
      }
    }, 100)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(settleTimer)
    }
  }, [isTargetPresent, scrollToMessage, targetMessageId, targetNonce])

  React.useEffect(() => {
    const isInitialMount = prevLatestRef.current === latestMessageId
    prevLatestRef.current = latestMessageId
    const isOwnMessage = Boolean(currentUserId) && latestMessageAuthorId === currentUserId
    if (!isInitialMount && latestMessageId && isOwnMessage && !targetMessageId) {
      scrollToEnd({ behavior: "smooth" })
    }
  }, [currentUserId, latestMessageAuthorId, latestMessageId, scrollToEnd, targetMessageId])

  return null
}
