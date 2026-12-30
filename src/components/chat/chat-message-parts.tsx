import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { PinIcon, ReplyIcon } from "lucide-react"
import { ChatMessageActions } from "@/components/chat/chat-message-actions"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
import { ChatMessageReplyQuote } from "@/components/chat/chat-reply-quote"
import { MessageAvatar, MessageHeader } from "@/components/ui/message"
import { formatMessageTimestamp } from "@/lib/chat/chat-formatters"
import type {
  ChatUserSummary,
  GroupedChatReaction,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

export function ChatMessageHeaderRow({
  message,
  authorName,
  isGrouped,
  isDeleted,
}: Readonly<{
  message: NormalizedChatMessage
  authorName: string
  isGrouped: boolean
  isDeleted: boolean
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const showEdited = Boolean(message.editedAtUtc) && !isDeleted
  const showPinned = message.isPinned && !isDeleted

  if (isGrouped) {
    if (!showEdited && !showPinned) {
      return null
    }
    return (
      <MessageHeader className="gap-1.5 text-[11px]">
        {showEdited && (
          <span className="italic">
            {chatExtraT("chatExtra.text.edited", { defaultValue: "(edited)" })}
          </span>
        )}
        {showPinned && (
          <span className="inline-flex items-center gap-0.5 text-primary">
            <PinIcon className="size-3" />
            {chatExtraT("chatExtra.text.pinned", { defaultValue: "Pinned" })}
          </span>
        )}
      </MessageHeader>
    )
  }

  return (
    <MessageHeader className="min-w-0 gap-1.5">
      <span className="min-w-0 truncate">{authorName}</span>
      <span className="shrink-0">·</span>
      <span className="shrink-0 whitespace-nowrap">
        {formatMessageTimestamp(message.createdAtUtc)}
      </span>
      {showEdited && (
        <span className="shrink-0 whitespace-nowrap italic">
          {chatExtraT("chatExtra.text.edited", { defaultValue: "(edited)" })}
        </span>
      )}
      {showPinned && (
        <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-primary">
          <PinIcon className="size-3" />
          {chatExtraT("chatExtra.text.pinned", { defaultValue: "Pinned" })}
        </span>
      )}
    </MessageHeader>
  )
}

export function MessageAuthorSlot({
  author,
  isMe,
  isGrouped,
}: Readonly<{
  author: ChatUserSummary
  isMe: boolean
  isGrouped: boolean
}>) {
  if (isMe) {
    return null
  }
  if (isGrouped) {
    return <div aria-hidden="true" className="w-8 shrink-0" />
  }
  return (
    <MessageAvatar className="mt-5 self-start overflow-visible bg-transparent group-has-data-[slot=message-footer]/message:translate-y-0">
      <ChatPresenceAvatar
        initials={author.initials}
        avatarUrl={author.avatarUrl}
        online={author.online}
      />
    </MessageAvatar>
  )
}

export function SwipeReplyBackdrop({
  swipeOffsetX,
  isReplyReady,
}: Readonly<{
  swipeOffsetX: number
  isReplyReady: boolean
}>) {
  if (Math.abs(swipeOffsetX) < 8) {
    return null
  }
  const sideClass = swipeOffsetX > 0 ? "left-1" : "right-1"
  const readyClass = isReplyReady
    ? "scale-110 bg-primary text-primary-foreground"
    : "scale-95 bg-muted text-muted-foreground"

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full shadow-xs transition-transform ${sideClass} ${readyClass}`}
    >
      <ReplyIcon className="size-4" />
    </div>
  )
}

export function MessageReplyQuoteSlot({
  message,
  parentMessage,
  parentAuthorName,
  isDeleted,
  isMe,
  onJumpToMessage,
}: Readonly<{
  message: NormalizedChatMessage
  parentMessage?: NormalizedChatMessage
  parentAuthorName?: string
  isDeleted: boolean
  isMe: boolean
  onJumpToMessage: (messageId: string) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (!message.parentMessageId || isDeleted) {
    return null
  }
  return (
    <ChatMessageReplyQuote
      parentMessageId={message.parentMessageId}
      parentMessage={parentMessage}
      parentAuthorName={parentAuthorName ?? chatExtraT("chatExtra.text.earlierMessage")}
      isMe={isMe}
      onJumpToParent={onJumpToMessage}
    />
  )
}

export function MessageDesktopActionsSlot({
  visible,
  message,
  isMe,
  canModerate,
  isPinning,
  reactions,
  onToggleReaction,
  onReply,
  onEdit,
  onDelete,
  onTogglePin,
}: Readonly<{
  visible: boolean
  message: NormalizedChatMessage
  isMe: boolean
  canModerate: boolean
  isPinning?: boolean
  reactions: GroupedChatReaction[]
  onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
  onReply: () => void
  onEdit: () => void
  onDelete: () => void
  onTogglePin: () => void
}>) {
  if (!visible) {
    return null
  }
  return (
    <ChatMessageActions
      message={message}
      isMe={isMe}
      canModerate={canModerate}
      isPinning={isPinning}
      allowReply
      onReact={(emoji) => {
        const match = reactions.find((r) => r.emoji === emoji)
        onToggleReaction(message.id, emoji, Boolean(match?.reactedByMe))
      }}
      onReply={onReply}
      onEdit={onEdit}
      onDelete={onDelete}
      onTogglePin={onTogglePin}
    />
  )
}
