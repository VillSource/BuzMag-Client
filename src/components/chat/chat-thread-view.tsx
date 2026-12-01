import * as React from "react"
import {
  ArrowLeftIcon,
  FileTextIcon,
  HashIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import type {
  ChatAttachmentItem,
  ChatConversation,
  ChatMessageItem,
} from "@/adapters/types"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Avatar, AvatarBadge, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Marker, MarkerContent } from "@/components/ui/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@/components/ui/message"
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
  const [draft, setDraft] = React.useState("")
  const [pendingAttachments, setPendingAttachments] = React.useState<
    ChatAttachmentItem[]
  >([])
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleSubmit = React.useCallback(() => {
    const trimmed = draft.trim()
    if (!trimmed && pendingAttachments.length === 0) {
      return
    }
    onSendMessage({
      text: trimmed,
      attachments:
        pendingAttachments.length > 0 ? pendingAttachments : undefined,
    })
    setDraft("")
    setPendingAttachments([])
  }, [draft, onSendMessage, pendingAttachments])

  const handleFileChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? [])
      if (files.length === 0) {
        return
      }
      const next: ChatAttachmentItem[] = files.map((file) => ({
        id: `pending-${file.name}-${Date.now()}`,
        title: file.name,
        description: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        kind: file.type.startsWith("image/") ? "image" : "file",
      }))
      setPendingAttachments((prev) => [...prev, ...next])
      event.target.value = ""
    },
    []
  )

  const handleRemovePending = React.useCallback((attachmentId: string) => {
    setPendingAttachments((prev) =>
      prev.filter((item) => item.id !== attachmentId)
    )
  }, [])

  const groupedEntries = React.useMemo(() => {
    const entries: Array<
      | { kind: "marker"; id: string; label: string }
      | { kind: "message"; id: string; message: ChatMessageItem }
    > = []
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
  }, [messages])

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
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

      <div className="min-h-0 flex-1">
        {isLoadingMessages ? (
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
                  {groupedEntries.map((entry, idx) => {
                    const isLast = idx === groupedEntries.length - 1
                    if (entry.kind === "marker") {
                      return (
                        <MessageScrollerItem key={entry.id}>
                          <Marker variant="separator">
                            <MarkerContent>{entry.label}</MarkerContent>
                          </Marker>
                        </MessageScrollerItem>
                      )
                    }

                    const msg = entry.message
                    const align = msg.isMe ? "end" : "start"
                    return (
                      <MessageScrollerItem
                        key={entry.id}
                        scrollAnchor={isLast}
                      >
                        <Message align={align}>
                          <MessageAvatar>
                            <Avatar size="default">
                              <AvatarFallback>
                                {msg.senderInitials}
                              </AvatarFallback>
                            </Avatar>
                          </MessageAvatar>

                          <MessageContent>
                            <MessageHeader className="gap-2">
                              <span>{msg.senderName}</span>
                              <span>·</span>
                              <span>{msg.timestamp}</span>
                            </MessageHeader>

                            <BubbleGroup>
                              {msg.text && (
                                <Bubble
                                  align={align}
                                  variant={msg.isMe ? "default" : "muted"}
                                  className={
                                    msg.reactions && msg.reactions.length > 0
                                      ? "mb-3"
                                      : undefined
                                  }
                                >
                                  <BubbleContent>{msg.text}</BubbleContent>
                                  {msg.reactions &&
                                    msg.reactions.length > 0 && (
                                      <BubbleReactions
                                        align={msg.isMe ? "start" : "end"}
                                      >
                                        {msg.reactions.map((reaction) => (
                                          <span
                                            key={reaction.emoji}
                                            className="inline-flex items-center gap-1 px-1 text-xs"
                                          >
                                            <span>{reaction.emoji}</span>
                                            <span>{reaction.count}</span>
                                          </span>
                                        ))}
                                      </BubbleReactions>
                                    )}
                                </Bubble>
                              )}

                              {msg.attachments &&
                                msg.attachments.length > 0 && (
                                  <AttachmentGroup className="flex-wrap overflow-visible">
                                    {msg.attachments.map((att) => (
                                      <Attachment key={att.id} size="sm">
                                        <AttachmentMedia>
                                          <FileTextIcon />
                                        </AttachmentMedia>
                                        <AttachmentContent>
                                          <AttachmentTitle>
                                            {att.title}
                                          </AttachmentTitle>
                                          <AttachmentDescription>
                                            {att.description}
                                          </AttachmentDescription>
                                        </AttachmentContent>
                                      </Attachment>
                                    ))}
                                  </AttachmentGroup>
                                )}
                            </BubbleGroup>

                            {msg.isMe && msg.status && (
                              <MessageFooter>{msg.status}</MessageFooter>
                            )}
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    )
                  })}
                </MessageGroup>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
        )}
      </div>

      <Separator />

      <div className="flex shrink-0 flex-col gap-2 p-3">
        {pendingAttachments.length > 0 && (
          <AttachmentGroup>
            {pendingAttachments.map((att) => (
              <Attachment key={att.id} size="xs">
                <AttachmentMedia>
                  <FileTextIcon />
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{att.title}</AttachmentTitle>
                  <AttachmentDescription>
                    {att.description}
                  </AttachmentDescription>
                </AttachmentContent>
                <AttachmentActions>
                  <AttachmentAction
                    onClick={() => handleRemovePending(att.id)}
                    aria-label={`Remove ${att.title}`}
                  >
                    <XIcon />
                  </AttachmentAction>
                </AttachmentActions>
              </Attachment>
            ))}
          </AttachmentGroup>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        <InputGroup>
          <InputGroupTextarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault()
                handleSubmit()
              }
            }}
            placeholder={`Message ${conversation.title}...`}
            rows={1}
            className="min-h-10 max-h-32"
          />
          <InputGroupAddon align="block-end" className="justify-between">
            <InputGroupButton
              size="icon-xs"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach files"
            >
              <PaperclipIcon />
            </InputGroupButton>

            <InputGroupButton
              variant="default"
              size="xs"
              disabled={
                isSending ||
                (!draft.trim() && pendingAttachments.length === 0)
              }
              onClick={handleSubmit}
            >
              {isSending ? <Spinner /> : <SendHorizontalIcon />}
              <span>{isSending ? "Sending" : "Send"}</span>
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </div>
    </div>
  )
}
