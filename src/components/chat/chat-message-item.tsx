import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CheckCheckIcon } from "lucide-react"
import { ChatMessageBubbleStack } from "@/components/chat/chat-message-bubble"
import {
  ChatMessageHeaderRow,
  MessageAuthorSlot,
  MessageDesktopActionsSlot,
  MessageReplyQuoteSlot,
  SwipeReplyBackdrop,
} from "@/components/chat/chat-message-parts"
import { Message, MessageContent, MessageFooter } from "@/components/ui/message"
import { MessageScrollerItem } from "@/components/ui/message-scroller"
import { useMobileMessageGestures } from "@/hooks/use-mobile-message-gestures"
import { groupMessageReactions } from "@/lib/chat/chat-formatters"
import type {
  ChatUserSummary,
  NormalizedChatAttachment,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

function isMessageTombstoned(message: NormalizedChatMessage): boolean {
  return (
    Boolean(message.deletedAtUtc) || (message.body === null && message.attachments.length === 0)
  )
}

function resolveRowClass(isGrouped: boolean): string {
  const spacing = isGrouped ? "mt-1" : "mt-3.5 first:mt-0"
  return `${spacing} [content-visibility:visible]`
}

function resolveHighlightClass(isHighlighted?: boolean): string {
  return isHighlighted
    ? "relative overflow-x-clip rounded-xl bg-primary/10 p-1.5 ring-1 ring-primary/30 transition-colors"
    : "relative overflow-x-clip"
}

function resolveSwipeStyle(swipeOffsetX: number, isSwiping: boolean): React.CSSProperties {
  return {
    transform: swipeOffsetX ? `translate3d(${swipeOffsetX}px, 0, 0)` : undefined,
    transition: isSwiping ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  }
}

function SeenIndicatorFooter({ show }: Readonly<{ show: boolean }>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  if (!show) {
    return null
  }
  return (
    <MessageFooter>
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        <CheckCheckIcon className="size-3.5 text-primary" />
        {chatExtraT("chatExtra.text.seen", { defaultValue: "Seen" })}
      </span>
    </MessageFooter>
  )
}

export interface ChatThreadMessageItemProps {
  message: NormalizedChatMessage
  parentMessage?: NormalizedChatMessage
  parentAuthorName?: string
  author: ChatUserSummary
  currentUserId: string
  isMobile?: boolean
  isArchived?: boolean
  isGroupedWithPrevious?: boolean
  canModerate?: boolean
  isPinning?: boolean
  isSavingEdit?: boolean
  seenByCount?: number
  isHighlighted?: boolean
  isExternallyEditing?: boolean
  onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
  onReplyMessage: (message: NormalizedChatMessage) => void
  onJumpToMessage: (messageId: string) => void
  onOpenMobileMenu?: (message: NormalizedChatMessage) => void
  onStartEdit?: (message: NormalizedChatMessage) => void
  onCancelExternalEdit?: () => void
  onEditMessage: (messageId: string, body: string) => Promise<boolean> | boolean | void
  onDeleteMessage: (messageId: string) => void
  onTogglePin: (message: NormalizedChatMessage) => void
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}

export const ChatThreadMessageItem = React.memo(function ChatThreadMessageItem(
  props: ChatThreadMessageItemProps
) {
  const { message, author, currentUserId } = props
  const isEditing = Boolean(props.isExternallyEditing)
  const isMe = message.authorUserId === currentUserId
  const isDeleted = isMessageTombstoned(message)
  const isGrouped = Boolean(props.isGroupedWithPrevious)
  const canInteract = !isDeleted && !isEditing && !props.isArchived

  const reactions = React.useMemo(
    () => groupMessageReactions(message.reactions, currentUserId),
    [currentUserId, message.reactions]
  )

  const gestures = useMobileMessageGestures({
    enabled: Boolean(props.isMobile) && canInteract,
    onLongPress: () => props.onOpenMobileMenu?.(message),
    onSwipeReply: () => props.onReplyMessage(message),
  })
  const handleSaveEdit = async (nextBody: string) => {
    const ok = await props.onEditMessage(message.id, nextBody)
    if (ok !== false) {
      props.onCancelExternalEdit?.()
    }
  }
  const handleToggleReaction = (messageId: string, emoji: string, alreadyReacted: boolean) => {
    if (!props.isArchived) {
      props.onToggleReaction(messageId, emoji, alreadyReacted)
    }
  }

  return (
    <MessageScrollerItem messageId={message.id} className={resolveRowClass(isGrouped)}>
      <div id={`chat-msg-${message.id}`} className={resolveHighlightClass(props.isHighlighted)}>
        <SwipeReplyBackdrop
          swipeOffsetX={gestures.swipeOffsetX}
          isReplyReady={gestures.isReplyReady}
        />
        <div
          {...gestures.touchHandlers}
          className={props.isMobile ? "touch-pan-y" : undefined}
          style={resolveSwipeStyle(gestures.swipeOffsetX, gestures.isSwiping)}
        >
          <Message align={isMe ? "end" : "start"}>
            <MessageAuthorSlot author={author} isMe={isMe} isGrouped={isGrouped} />
            <MessageContent className="gap-1.5">
              <ChatMessageHeaderRow
                message={message}
                authorName={author.name}
                isGrouped={isGrouped}
                isDeleted={isDeleted}
              />
              <ChatMessageBubbleStack
                message={message}
                isMe={isMe}
                isDeleted={isDeleted}
                isEditing={isEditing}
                isSavingEdit={props.isSavingEdit}
                reactions={reactions}
                replyQuoteSlot={
                  <MessageReplyQuoteSlot
                    message={message}
                    parentMessage={props.parentMessage}
                    parentAuthorName={props.parentAuthorName}
                    isDeleted={isDeleted}
                    isMe={isMe}
                    onJumpToMessage={props.onJumpToMessage}
                  />
                }
                actionsSlot={
                  <MessageDesktopActionsSlot
                    visible={!props.isMobile && canInteract}
                    message={message}
                    isMe={isMe}
                    canModerate={Boolean(props.canModerate)}
                    isPinning={props.isPinning}
                    reactions={reactions}
                    onToggleReaction={props.onToggleReaction}
                    onReply={() => props.onReplyMessage(message)}
                    onEdit={() => props.onStartEdit?.(message)}
                    onDelete={() => props.onDeleteMessage(message.id)}
                    onTogglePin={() => props.onTogglePin(message)}
                  />
                }
                onCancelEdit={() => props.onCancelExternalEdit?.()}
                onSaveEdit={handleSaveEdit}
                onToggleReaction={handleToggleReaction}
                onPreviewAttachment={props.onPreviewAttachment}
              />
              <SeenIndicatorFooter show={isMe && Boolean(props.seenByCount)} />
            </MessageContent>
          </Message>
        </div>
      </div>
    </MessageScrollerItem>
  )
})
