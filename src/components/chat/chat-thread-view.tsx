import * as React from "react"
import { ArrowLeftIcon, HashIcon, UsersIcon } from "lucide-react"
import type {
  ChatAttachmentItem,
  ChatConversation,
  ChatMessageItem,
} from "@/adapters/types"
import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThreadMessageItem } from "@/components/chat/chat-message-item"
import { Avatar, AvatarBadge, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Marker, MarkerContent } from "@/components/ui/marker"
import { MessageGroup } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
} from "@/components/ui/message-scroller"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

type ThreadEntry =
  | { kind: "marker"; id: string; label: string }
  | { kind: "message"; id: string; message: ChatMessageItem }

function groupMessagesByDate(messages: ChatMessageItem[]): ThreadEntry[] {
  const entries: ThreadEntry[] = []
  let lastDateGroup: string | null = null

  for (const msg of messages) {
    if (msg.dateGroup !== lastDateGroup) {
      entries.push({
        kind: "marker",
        id: `marker-${msg.dateGroup}-${msg.id}`,
        label: msg.dateGroup,
      })
      lastDateGroup = msg.dateGroup
    }
    entries.push({ kind: "message", id: msg.id, message: msg })
  }
  return entries
}

function AutoScrollOnNewMessage({ messageCount }: { messageCount: number }) {
  const { scrollToEnd } = useMessageScroller()
  const prevCountRef = React.useRef(messageCount)

  React.useEffect(() => {
    if (messageCount > prevCountRef.current) {
      scrollToEnd({ behavior: "smooth" })
    }
    prevCountRef.current = messageCount
  }, [messageCount, scrollToEnd])

  return null
}

function ChatThreadHeader({
  conversation,
  showBackButton,
  onBack,
}: {
  conversation: ChatConversation
  showBackButton: boolean
  onBack?: () => void
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 md:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {showBackButton && onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Back to conversations"
          >
            <ArrowLeftIcon />
          </Button>
        )}
        <Avatar size="default">
          <AvatarFallback>
            {conversation.type === "channel" ? (
              <HashIcon className="size-4" />
            ) : (
              conversation.initials
            )}
          </AvatarFallback>
          {conversation.online && <AvatarBadge />}
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold leading-tight">
            {conversation.title}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {conversation.subtitle}
          </span>
        </div>
      </div>

      <Badge variant="secondary" className="shrink-0">
        <UsersIcon />
        <span>{conversation.participants.length}</span>
      </Badge>
    </header>
  )
}

function ChatMessagesSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full flex-col justify-between gap-4 p-4 animate-in fade-in-0 duration-200"
    >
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
        <div className="flex items-start gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-14 w-72 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted-foreground">
        <Spinner className="size-3.5" />
        <span>Loading messages...</span>
      </div>
    </div>
  )
}

export interface ChatThreadViewProps {
  conversation: ChatConversation
  messages: ChatMessageItem[]
  isLoadingMessages?: boolean
  isSending?: boolean
  showBackButton?: boolean
  onBack?: () => void
  onSendMessage: (payload: {
    text: string
    attachments?: ChatAttachmentItem[]
  }) => void
}

export function ChatThreadView({
  conversation,
  messages,
  isLoadingMessages = false,
  isSending = false,
  showBackButton = false,
  onBack,
  onSendMessage,
}: ChatThreadViewProps) {
  const groupedEntries = React.useMemo(
    () => groupMessagesByDate(messages),
    [messages]
  )

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <ChatThreadHeader
        conversation={conversation}
        showBackButton={showBackButton}
        onBack={onBack}
      />

      <div className="min-h-0 flex-1">
        {isLoadingMessages ? (
          <ChatMessagesSkeleton />
        ) : (
          <MessageScrollerProvider
            key={conversation.id}
            autoScroll
            defaultScrollPosition="end"
          >
            <AutoScrollOnNewMessage messageCount={messages.length} />
            <MessageScroller className="animate-in fade-in-0 duration-200">
              <MessageScrollerViewport>
                <MessageScrollerContent className="p-4 pb-10">
                  <MessageGroup className="gap-4">
                    {groupedEntries.map((entry, idx) =>
                      entry.kind === "marker" ? (
                        <MessageScrollerItem key={entry.id}>
                          <Marker variant="separator">
                            <MarkerContent>{entry.label}</MarkerContent>
                          </Marker>
                        </MessageScrollerItem>
                      ) : (
                        <ChatThreadMessageItem
                          key={entry.id}
                          message={entry.message}
                          scrollAnchor={idx === groupedEntries.length - 1}
                        />
                      )
                    )}
                  </MessageGroup>
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
        )}
      </div>

      <Separator />

      <ChatComposer
        conversationTitle={conversation.title}
        isSending={isSending}
        onSendMessage={onSendMessage}
      />
    </div>
  )
}
