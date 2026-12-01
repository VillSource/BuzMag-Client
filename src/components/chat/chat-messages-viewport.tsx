import * as React from "react"
import { ChatThreadMessageItem } from "@/components/chat/chat-message-item"
import {
  AutoScrollAndTargetTracker,
  ChatMessagesSkeleton,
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
}: {
  entry: GroupedThreadEntry
  viewportProps: ChatMessagesViewportProps
}) {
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
      isGroupedWithPrevious={entry.isGrouped}
      canModerate={viewportProps.conversation.isCurrentUserAdmin}
      seenByCount={
        viewportProps.seenCountByMessageId.get(entry.message.id) ?? 0
      }
      isHighlighted={entry.message.id === viewportProps.highlightedMessageId}
      isExternallyEditing={entry.message.id === viewportProps.editingMessageId}
      onToggleReaction={viewportProps.onToggleReaction}
      onReplyMessage={viewportProps.onReplyMessage}
      onJumpToMessage={viewportProps.onJumpToMessage}
      onOpenMobileMenu={viewportProps.onOpenMobileMenu}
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
  isLoadingMessages: boolean
  seenCountByMessageId: Map<string, number>
  getUserSummary: (userId: string) => ChatUserSummary
  onLoadOlder: (targetMessageId?: string) => void
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
  onReplyMessage: (message: NormalizedChatMessage) => void
  onJumpToMessage: (messageId: string) => void
  onOpenMobileMenu: (message: NormalizedChatMessage) => void
  onCancelExternalEdit: () => void
  onEditMessage: (messageId: string, body: string) => void
  onDeleteMessage: (messageId: string) => void
  onTogglePin: (message: NormalizedChatMessage) => void
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}

export function ChatMessagesViewport(props: ChatMessagesViewportProps) {
  const groupedEntries = React.useMemo(
    () => groupMessagesByDateAndBurst(props.messages),
    [props.messages]
  )

  const isTargetPresent = React.useMemo(
    () =>
      Boolean(
        props.highlightedMessageId &&
          props.messagesById.has(props.highlightedMessageId)
      ),
    [props.highlightedMessageId, props.messagesById]
  )

  useAutoLoadOlderForTarget({
    targetMessageId: props.highlightedMessageId,
    isTargetPresent,
    hasMoreMessages: props.hasMoreMessages,
    isLoadingOlder: props.isLoadingOlder,
    isLoadingMessages: props.isLoadingMessages,
    onLoadOlder: props.onLoadOlder,
  })

  const hasTarget = Boolean(props.highlightedMessageId)
  const isJumpingToUnloadedTarget = Boolean(
    hasTarget && !isTargetPresent && (props.hasMoreMessages || props.isLoadingOlder)
  )
  const firstMessageId = props.messages[0]?.id
  const latestMessageId = props.messages[props.messages.length - 1]?.id
  const { onLoadOlder } = props
  const handleLoadOlderForScroll = React.useCallback(
    () => onLoadOlder(),
    [onLoadOlder]
  )

  const history = useChatInfiniteHistory({
    channelId: props.conversation.id,
    firstMessageId,
    hasMoreMessages: props.hasMoreMessages,
    isLoadingOlder: props.isLoadingOlder,
    isLoadingMessages: props.isLoadingMessages,
    hasTarget,
    onLoadOlder: handleLoadOlderForScroll,
  })

  if (props.isLoadingMessages) {
    return <ChatMessagesSkeleton />
  }
  if (props.messages.length === 0) {
    return <EmptyChannelMessagesState title={props.conversation.title} />
  }

  return (
    <MessageScrollerProvider
      key={props.conversation.id}
      autoScroll={!hasTarget}
      defaultScrollPosition="end"
    >
      <AutoScrollAndTargetTracker
        latestMessageId={latestMessageId}
        targetMessageId={props.highlightedMessageId}
        targetNonce={props.targetNonce}
        isTargetPresent={isTargetPresent}
      />
      <MessageScroller>
        <JumpingToMessageBanner visible={isJumpingToUnloadedTarget} />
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
          onTouchMove={history.handleUserScrollIntent}
        >
          <MessageScrollerContent className="justify-end gap-0 p-4 pb-4">
            <OlderMessagesTopSentinel
              hasMore={props.hasMoreMessages}
              isLoadingOlder={props.isLoadingOlder}
              onLoadOlder={history.triggerLoadOlder}
            />

            {groupedEntries.map((entry) => (
              <ViewportEntryRow
                key={entry.id}
                entry={entry}
                viewportProps={props}
              />
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
