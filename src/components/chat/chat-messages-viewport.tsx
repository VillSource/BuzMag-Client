import { useTranslation } from "react-i18next"
import * as React from "react"
import { ChatThreadMessageItem } from "@/components/chat/chat-message-item"
import {
  AutoScrollAndTargetTracker,
  ChatMessagesErrorState,
  ChatMessagesSkeleton,
  ChatMessagesSyncingBanner,
  EmptyChannelMessagesState,
  JumpingToMessageBanner,
  OlderMessagesTopSentinel,
} from "@/components/chat/chat-scroller-helpers"
import { Marker, MarkerContent } from "@/components/ui/marker"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { useChatInfiniteHistory } from "@/hooks/use-chat-infinite-history"
import {
  type GroupedThreadEntry,
  groupMessagesByDateAndBurst,
  useAutoLoadOlderForTarget,
} from "@/lib/chat/chat-thread-grouping"
import type {
  ChatUserSummary,
  NormalizedChatAttachment,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

function ViewportEntryRow({
  entry,
  viewportProps,
}: Readonly<{
  entry: GroupedThreadEntry
  viewportProps: ChatMessagesViewportProps
}>) {
  if (entry.kind === "marker") {
    return (
      <MessageScrollerItem className="my-3 [content-visibility:visible]">
        <Marker variant="separator">
          <MarkerContent>{entry.label}</MarkerContent>
        </Marker>
      </MessageScrollerItem>
    )
  }

  const parentMsg = entry.message.parentMessageId
    ? (viewportProps.replyParentsById.get(entry.message.parentMessageId) ??
      viewportProps.messagesById.get(entry.message.parentMessageId))
    : undefined
  const parentAuthorName = parentMsg
    ? viewportProps.getUserSummary(parentMsg.authorUserId).name
    : undefined

  return (
    <ChatThreadMessageItem
      message={entry.message}
      parentMessage={parentMsg}
      parentAuthorName={parentAuthorName}
      author={viewportProps.getUserSummary(entry.message.authorUserId)}
      currentUserId={viewportProps.currentUserId}
      isMobile={viewportProps.isMobile}
      isArchived={viewportProps.conversation.isArchived}
      isGroupedWithPrevious={entry.isGrouped}
      canModerate={viewportProps.conversation.isCurrentUserAdmin}
      isPinning={viewportProps.isPinning}
      isSavingEdit={
        viewportProps.isEditingMessage && entry.message.id === viewportProps.editingMessageId
      }
      seenByCount={viewportProps.seenCountByMessageId.get(entry.message.id) ?? 0}
      isHighlighted={entry.message.id === viewportProps.highlightedMessageId}
      isExternallyEditing={entry.message.id === viewportProps.editingMessageId}
      onToggleReaction={viewportProps.onToggleReaction}
      onReplyMessage={viewportProps.onReplyMessage}
      onJumpToMessage={viewportProps.onJumpToMessage}
      onOpenMobileMenu={viewportProps.onOpenMobileMenu}
      onStartEdit={viewportProps.onStartEdit}
      onCancelExternalEdit={viewportProps.onCancelExternalEdit}
      onEditMessage={viewportProps.onEditMessage}
      onDeleteMessage={viewportProps.onDeleteMessage}
      onTogglePin={viewportProps.onTogglePin}
      onPreviewAttachment={viewportProps.onPreviewAttachment}
    />
  )
}

export interface ChatMessagesViewportProps {
  conversation: ResolvedChatConversation
  messages: NormalizedChatMessage[]
  messagesById: Map<string, NormalizedChatMessage>
  replyParentsById: Map<string, NormalizedChatMessage>
  currentUserId: string
  isMobile: boolean
  highlightedMessageId?: string
  targetNonce?: number
  editingMessageId: string | null
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  olderLoadError?: boolean
  isLoadingMessages: boolean
  isFetchingMessages?: boolean
  isError?: boolean
  isPinning?: boolean
  isEditingMessage?: boolean
  seenCountByMessageId: Map<string, number>
  getUserSummary: (userId: string) => ChatUserSummary
  onRetry?: () => void
  onLoadOlder: (targetMessageId?: string) => void
  onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
  onReplyMessage: (message: NormalizedChatMessage) => void
  onJumpToMessage: (messageId: string) => void
  onOpenMobileMenu: (message: NormalizedChatMessage) => void
  onStartEdit: (message: NormalizedChatMessage) => void
  onCancelExternalEdit: () => void
  onEditMessage: (messageId: string, body: string) => Promise<boolean> | boolean | void
  onDeleteMessage: (messageId: string) => void
  onTogglePin: (message: NormalizedChatMessage) => void
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}

function resolveEmptyOrErrorView(props: ChatMessagesViewportProps): React.ReactNode | null {
  if (props.isLoadingMessages) {
    return <ChatMessagesSkeleton />
  }
  if (props.isError && props.messages.length === 0) {
    return <ChatMessagesErrorState onRetry={props.onRetry} />
  }
  if (props.messages.length === 0) {
    return <EmptyChannelMessagesState title={props.conversation.title} />
  }
  return null
}

function isPullingDownToOlder(startY: number | null, currentY: number | undefined): boolean {
  return startY !== null && currentY !== undefined && currentY - startY > 12
}

function shouldShowSyncingBanner(
  props: ChatMessagesViewportProps,
  isJumpingToUnloadedTarget: boolean
): boolean {
  return Boolean(props.isFetchingMessages && !props.isLoadingMessages && !isJumpingToUnloadedTarget)
}

export function ChatMessagesViewport(props: Readonly<ChatMessagesViewportProps>) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const touchStartYRef = React.useRef<number | null>(null)
  const groupedEntries = React.useMemo(
    () => groupMessagesByDateAndBurst(props.messages, language),
    [props.messages, language]
  )
  const isTargetPresent = Boolean(
    props.highlightedMessageId && props.messagesById.has(props.highlightedMessageId)
  )
  const isJumpExhausted = useAutoLoadOlderForTarget({
    targetMessageId: props.highlightedMessageId,
    isTargetPresent,
    hasMoreMessages: props.hasMoreMessages,
    isLoadingOlder: props.isLoadingOlder,
    isLoadingMessages: props.isLoadingMessages,
    olderLoadError: props.olderLoadError,
    onLoadOlder: props.onLoadOlder,
  })
  const hasTarget = Boolean(props.highlightedMessageId)
  const isJumpingToUnloadedTarget =
    hasTarget &&
    !isTargetPresent &&
    !isJumpExhausted &&
    (props.hasMoreMessages || props.isLoadingOlder)
  const latestMessage = props.messages.at(-1)
  const { onLoadOlder } = props
  const handleLoadOlderForScroll = React.useCallback(() => onLoadOlder(), [onLoadOlder])
  const history = useChatInfiniteHistory({
    channelId: props.conversation.id,
    firstMessageId: props.messages[0]?.id,
    hasMoreMessages: props.hasMoreMessages,
    isLoadingOlder: props.isLoadingOlder,
    isLoadingMessages: props.isLoadingMessages,
    hasTarget,
    onLoadOlder: handleLoadOlderForScroll,
  })

  const fallbackView = resolveEmptyOrErrorView(props)
  if (fallbackView) {
    return fallbackView
  }

  return (
    <MessageScrollerProvider
      key={props.conversation.id}
      autoScroll={!hasTarget}
      defaultScrollPosition="end"
    >
      <AutoScrollAndTargetTracker
        latestMessageId={latestMessage?.id}
        latestMessageAuthorId={latestMessage?.authorUserId}
        currentUserId={props.currentUserId}
        targetMessageId={props.highlightedMessageId}
        targetNonce={props.targetNonce}
        isTargetPresent={isTargetPresent}
      />
      <MessageScroller>
        <JumpingToMessageBanner visible={isJumpingToUnloadedTarget} />
        <ChatMessagesSyncingBanner
          visible={shouldShowSyncingBanner(props, isJumpingToUnloadedTarget)}
        />
        <MessageScrollerViewport
          ref={history.viewportRef}
          preserveScrollOnPrepend={false}
          className="[overflow-anchor:none]"
          onScroll={history.handleViewportScroll}
          onWheel={(e) => {
            if (e.deltaY < 0) {
              history.handleUserScrollIntent()
            }
          }}
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0]?.clientY ?? null
          }}
          onTouchMove={(e) => {
            if (isPullingDownToOlder(touchStartYRef.current, e.touches[0]?.clientY)) {
              history.handleUserScrollIntent()
            }
          }}
          onTouchEnd={() => {
            touchStartYRef.current = null
          }}
        >
          <MessageScrollerContent className="justify-end gap-0 p-4 pb-4">
            <OlderMessagesTopSentinel
              hasMore={props.hasMoreMessages}
              isLoadingOlder={props.isLoadingOlder}
              onLoadOlder={history.triggerLoadOlder}
            />
            {groupedEntries.map((entry) => (
              <ViewportEntryRow key={entry.id} entry={entry} viewportProps={props} />
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
