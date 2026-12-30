import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertCircleIcon, HistoryIcon, MessageSquareIcon, RefreshCwIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { MessageScrollerItem } from "@/components/ui/message-scroller"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

export function ChatMessagesSkeleton({ label }: Readonly<{ label?: string }>) {
  const { t } = useChatExtraTranslation()
  const displayLabel = label ?? t("chat.loadingMessages")
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={displayLabel}
      className="relative flex h-full flex-col justify-end gap-4 overflow-hidden p-4 animate-in fade-in-0 duration-150"
    >
      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-xs">
          <Spinner className="size-3.5 text-primary" />
          <span>{displayLabel}</span>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-2.5 w-10" />
          </div>
          <Skeleton className="h-12 w-60 max-w-[68vw] rounded-2xl" />
        </div>
      </div>
      <div className="flex items-start justify-end">
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-10 w-48 max-w-[62vw] rounded-2xl" />
          <Skeleton className="h-2.5 w-10" />
        </div>
      </div>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-10" />
          </div>
          <Skeleton className="h-16 w-72 max-w-[72vw] rounded-2xl" />
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="size-8 shrink-0" />
        <Skeleton className="h-10 w-44 max-w-[60vw] rounded-2xl" />
      </div>
      <div className="flex items-start justify-end">
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-12 w-56 max-w-[65vw] rounded-2xl" />
          <Skeleton className="h-2.5 w-12" />
        </div>
      </div>
    </div>
  )
}

export function EmptyChannelMessagesState({ title }: Readonly<{ title: string }>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>
            {chatExtraT("chatExtra.text.no_messages_yet", { defaultValue: "No messages yet" })}
          </EmptyTitle>
          <EmptyDescription>
            {chatExtraT("chatExtra.text.send_the_first_message_or_share_a_file_in", {
              defaultValue: "Send the first message or share a file in",
            })}{" "}
            {title}.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

export function ChatMessagesErrorState({ onRetry }: Readonly<{ onRetry?: () => void }>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Alert variant="destructive">
          <AlertCircleIcon className="size-4" />
          <AlertTitle>
            {chatExtraT("chatExtra.text.unable_to_load_messages", {
              defaultValue: "Unable to load messages",
            })}
          </AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3">
            <span>
              {chatExtraT("chatExtra.text.could_not_fetch_conversation_history_right_now", {
                defaultValue: "Could not fetch conversation history right now.",
              })}
            </span>
            {onRetry && (
              <div>
                <Button size="sm" variant="outline" onClick={onRetry}>
                  <RefreshCwIcon className="size-3.5" />
                  {chatExtraT("chatExtra.text.retry", { defaultValue: "Retry" })}
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}

export function OlderMessagesTopSentinel({
  hasMore,
  isLoadingOlder,
  onLoadOlder,
}: Readonly<{
  hasMore: boolean
  isLoadingOlder: boolean
  onLoadOlder: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (!hasMore) {
    return null
  }
  return (
    <MessageScrollerItem className="mb-3 flex h-8 items-center justify-center [content-visibility:visible]">
      {isLoadingOlder ? (
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <Spinner className="size-3.5" />
          <span>
            {chatExtraT("chatExtra.text.loading_older_messages", {
              defaultValue: "Loading older messages...",
            })}
          </span>
        </div>
      ) : (
        <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={onLoadOlder}>
          <HistoryIcon className="size-3.5" />
          <span>
            {chatExtraT("chatExtra.text.load_older_messages", {
              defaultValue: "Load older messages",
            })}
          </span>
        </Button>
      )}
    </MessageScrollerItem>
  )
}

export function JumpingToMessageBanner({ visible }: Readonly<{ visible: boolean }>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (!visible) {
    return null
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-xs">
        <Spinner className="size-3.5 text-primary" />
        <span>
          {chatExtraT("chatExtra.text.loading_message", { defaultValue: "Loading message..." })}
        </span>
      </div>
    </div>
  )
}

export function ChatMessagesSyncingBanner({ visible }: Readonly<{ visible: boolean }>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (!visible) {
    return null
  }
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center animate-in fade-in-0 duration-150"
    >
      <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/95 px-2.5 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-xs">
        <Spinner className="size-3 text-primary" />
        <span>
          {chatExtraT("chatExtra.text.syncing_messages", { defaultValue: "Syncing messages..." })}
        </span>
      </div>
    </div>
  )
}

export { AutoScrollAndTargetTracker } from "@/components/chat/chat-scroll-target-tracker"
