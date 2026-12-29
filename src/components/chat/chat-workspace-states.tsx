import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertCircleIcon, ArrowLeftIcon, MessageSquareIcon, RefreshCwIcon } from "lucide-react"
import { ChatMessagesSkeleton } from "@/components/chat/chat-scroller-helpers"
import { ChatThreadHeader } from "@/components/chat/chat-thread-header"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import type { ResolvedChatConversation } from "@/lib/chat/chat-types"

const CONVERSATION_ROW_KEYS = ["conv-1", "conv-2", "conv-3", "conv-4", "conv-5", "conv-6", "conv-7"]

function ChatThreadHeaderSkeleton({
  showMobileBack = false,
}: Readonly<{
  showMobileBack?: boolean
}>) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 md:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {showMobileBack && <Skeleton className="size-8 rounded-md md:hidden" />}
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="h-7 w-12 rounded-md" />
      </div>
    </div>
  )
}

function ChatThreadBodySkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end gap-4 overflow-hidden p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-12 w-56 max-w-[65vw] rounded-2xl" />
        </div>
      </div>
      <div className="flex items-start justify-end gap-3">
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-10 w-44 max-w-[60vw] rounded-2xl" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-16 w-72 max-w-[70vw] rounded-2xl" />
        </div>
      </div>
      <div className="flex items-start justify-end gap-3">
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-12 w-52 max-w-[65vw] rounded-2xl" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  )
}

function ChatComposerSkeleton() {
  return (
    <div className="shrink-0 p-3">
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  )
}

export function ChatWorkspaceSkeleton() {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t("chat.loadingChats")}
      className="flex h-full min-h-0 flex-1 overflow-hidden animate-in fade-in-0 duration-200"
    >
      <div className="flex h-full w-full flex-col bg-background md:w-[310px] md:shrink-0 md:border-r">
        <div className="flex shrink-0 flex-col gap-2.5 border-b p-3">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-24" />
            <div className="flex items-center gap-1">
              <Skeleton className="size-7 rounded-md" />
              <Skeleton className="size-7 rounded-md" />
              <Skeleton className="size-7 rounded-md" />
              <Skeleton className="size-7 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden p-2">
          {CONVERSATION_ROW_KEYS.map((key, index) => (
            <div key={key} className="flex items-center gap-3 rounded-lg px-2.5 py-2.5">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className={index % 2 === 0 ? "h-3.5 w-28" : "h-3.5 w-36"} />
                  <Skeleton className="h-3 w-10 shrink-0" />
                </div>
                <Skeleton className={index % 3 === 0 ? "h-3 w-4/5" : "h-3 w-3/5"} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="hidden min-w-0 flex-1 flex-col md:flex">
        <ChatThreadHeaderSkeleton />
        <ChatThreadBodySkeleton />
        <ChatComposerSkeleton />
      </div>
    </div>
  )
}

export function ChatEmptyThreadState() {
  const { t } = useTranslation()
  return (
    <div className="flex h-full items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>{t("chat.selectConversation")}</EmptyTitle>
          <EmptyDescription>
            Choose a thread from the list to view messages. Unread threads stay unread until you
            open them.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

export function ChatThreadLoadingState({
  conversation,
  showBackButton = false,
  onBack,
}: {
  conversation?: ResolvedChatConversation
  showBackButton?: boolean
  onBack?: () => void
} = {}) {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t("chat.loadingConversation")}
      className="flex h-full min-h-0 flex-1 flex-col bg-background animate-in fade-in-0 duration-150"
    >
      {conversation ? (
        <ChatThreadHeader
          conversation={conversation}
          typingLabel={null}
          showBackButton={showBackButton}
          isLoading
          loadingLabel={t("chat.loadingMessages")}
          onBack={onBack}
          onOpenPinned={() => undefined}
          onOpenSearch={() => undefined}
          onOpenDetails={() => undefined}
        />
      ) : (
        <ChatThreadHeaderSkeleton showMobileBack={showBackButton} />
      )}
      <div className="min-h-0 flex-1">
        <ChatMessagesSkeleton />
      </div>
      <ChatComposerSkeleton />
    </div>
  )
}

export function ChatThreadNotFoundState({
  onBack,
  onRetry,
}: Readonly<{
  onBack?: () => void
  onRetry?: () => void
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Alert variant="destructive">
          <AlertCircleIcon className="size-4" />
          <AlertTitle>{t("chat.unavailable")}</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3">
            <span>{t("chat.unavailableDescription")}</span>
            <div className="flex flex-wrap gap-2">
              {onRetry && (
                <Button size="sm" variant="outline" onClick={onRetry}>
                  <RefreshCwIcon className="size-3.5" />
                  {t("chat.retry")}
                </Button>
              )}
              {onBack && (
                <Button size="sm" variant="secondary" onClick={onBack}>
                  <ArrowLeftIcon className="size-3.5" />
                  {t("chat.backToChats")}
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}
