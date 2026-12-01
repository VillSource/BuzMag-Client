import * as React from "react"
import { HistoryIcon, MessageSquareIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  MessageScrollerItem,
  useMessageScroller,
} from "@/components/ui/message-scroller"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

export function ChatMessagesSkeleton() {
  return (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-12 w-64 rounded-xl" />
          </div>
        </div>
        <div className="flex items-start justify-end gap-3">
          <div className="flex flex-col items-end gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-10 w-52 rounded-xl" />
          </div>
          <Skeleton className="size-8 rounded-full" />
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted-foreground">
        <Spinner className="size-3.5" />
        <span>Loading messages...</span>
      </div>
    </div>
  )
}

export function EmptyChannelMessagesState({ title }: { title: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>
            Send the first message or share a file in {title}.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

export function OlderMessagesTopSentinel({
  hasMore,
  isLoadingOlder,
  onLoadOlder,
}: {
  hasMore: boolean
  isLoadingOlder: boolean
  onLoadOlder: () => void
}) {
  if (!hasMore) {
    return null
  }
  return (
    <MessageScrollerItem className="mb-3 flex h-8 items-center justify-center [content-visibility:visible]">
      {isLoadingOlder ? (
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Spinner className="size-3.5" />
          <span>Loading older messages...</span>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          className="text-muted-foreground"
          onClick={onLoadOlder}
        >
          <HistoryIcon className="size-3.5" />
          <span>Load older messages</span>
        </Button>
      )}
    </MessageScrollerItem>
  )
}

export function JumpingToMessageBanner({ visible }: { visible: boolean }) {
  if (!visible) {
    return null
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-xs">
        <Spinner className="size-3.5 text-primary" />
        <span>Loading replied message...</span>
      </div>
    </div>
  )
}

export function AutoScrollAndTargetTracker({
  latestMessageId,
  targetMessageId,
  targetNonce = 0,
  isTargetPresent,
}: {
  latestMessageId: string | undefined
  targetMessageId: string | undefined
  targetNonce?: number
  isTargetPresent: boolean
}) {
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
    if (!isInitialMount && latestMessageId && !targetMessageId) {
      scrollToEnd({ behavior: "smooth" })
    }
  }, [latestMessageId, scrollToEnd, targetMessageId])

  return null
}
