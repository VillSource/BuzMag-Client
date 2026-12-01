import * as React from "react"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatMessagesViewport } from "@/components/chat/chat-messages-viewport"
import { ChatThreadHeader } from "@/components/chat/chat-thread-header"
import { ChatThreadOverlays } from "@/components/chat/chat-thread-overlays"
import { Separator } from "@/components/ui/separator"
import { toPreviewableFileAsset } from "@/hooks/use-chat-attachments"
import { useFilesDownloadMutation } from "@/hooks/use-files-queries"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  buildSeenCountMap,
  useJumpToMessageState,
} from "@/lib/chat/chat-thread-grouping"
import type {
  ChatUserSummary,
  NormalizedChatAttachment,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export interface ChatThreadViewProps {
  conversation: ResolvedChatConversation
  messages: NormalizedChatMessage[]
  messagesById: Map<string, NormalizedChatMessage>
  replyParentsById: Map<string, NormalizedChatMessage>
  currentUserId: string
  highlightedMessageId?: string
  typingLabel: string | null
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  isLoadingMessages?: boolean
  isSending?: boolean
  showBackButton?: boolean
  mentionableUsers: ChatUserSummary[]
  getUserSummary: (userId: string) => ChatUserSummary
  onBack?: () => void
  onLoadOlder: (targetMessageId?: string) => void
  onTyping: () => void
  onSendMessage: (payload: {
    body: string | null
    parentMessageId: string | null
    attachments: SendMessageAttachmentInput[] | null
  }) => void
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
  onEditMessage: (messageId: string, body: string) => void
  onDeleteMessage: (messageId: string) => void
  onTogglePin: (message: NormalizedChatMessage) => void
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}

function useThreadLocalUiState(
  channelId: string,
  messagesById: Map<string, NormalizedChatMessage>,
  replyParentsById: Map<string, NormalizedChatMessage>
) {
  const [previewFile, setPreviewFile] =
    React.useState<NormalizedFileAsset | null>(null)
  const [replyingTo, setReplyingTo] =
    React.useState<NormalizedChatMessage | null>(null)
  const [mobileMenuMessage, setMobileMenuMessage] =
    React.useState<NormalizedChatMessage | null>(null)
  const [editingMessageId, setEditingMessageId] = React.useState<string | null>(
    null
  )

  const handleStartReply = React.useCallback(
    (msg: NormalizedChatMessage) => {
      setReplyingTo(
        msg.parentMessageId
          ? (replyParentsById.get(msg.parentMessageId) ??
              messagesById.get(msg.parentMessageId) ??
              msg)
          : msg
      )
    },
    [messagesById, replyParentsById]
  )

  const handlePreviewAttachment = React.useCallback(
    (att: NormalizedChatAttachment) =>
      setPreviewFile(toPreviewableFileAsset(att, channelId)),
    [channelId]
  )

  const liveMobileMessage = mobileMenuMessage
    ? (messagesById.get(mobileMenuMessage.id) ?? mobileMenuMessage)
    : null

  return {
    previewFile,
    setPreviewFile,
    replyingTo,
    setReplyingTo,
    setMobileMenuMessage,
    liveMobileMessage,
    editingMessageId,
    setEditingMessageId,
    handleStartReply,
    handlePreviewAttachment,
  }
}

function resolveReplyParentId(
  replyingTo: NormalizedChatMessage | null
): string | null {
  return replyingTo ? (replyingTo.parentMessageId ?? replyingTo.id) : null
}

function resolveComposerPlaceholder(
  conversation: ResolvedChatConversation
): string {
  return conversation.isArchived
    ? "This channel is archived"
    : `Message ${conversation.title}...`
}

function ThreadComposerSection({
  props,
  replyingTo,
  onClearReply,
}: {
  props: ChatThreadViewProps
  replyingTo: NormalizedChatMessage | null
  onClearReply: () => void
}) {
  const { conversation, getUserSummary } = props
  return (
    <ChatComposer
      channelId={conversation.id}
      placeholder={resolveComposerPlaceholder(conversation)}
      disabled={conversation.isArchived}
      isSending={props.isSending ?? false}
      mentionableUsers={props.mentionableUsers}
      replyingTo={
        replyingTo
          ? {
              message: replyingTo,
              authorName: getUserSummary(replyingTo.authorUserId).name,
            }
          : null
      }
      onCancelReply={onClearReply}
      onTyping={props.onTyping}
      onSendMessage={({ body, attachments }) => {
        props.onSendMessage({
          body,
          parentMessageId: resolveReplyParentId(replyingTo),
          attachments,
        })
        onClearReply()
      }}
    />
  )
}

export function ChatThreadView(props: ChatThreadViewProps) {
  const {
    conversation,
    currentUserId,
    messagesById,
    replyParentsById,
    getUserSummary,
  } = props
  const isMobile = useIsMobile()
  const fileDownloadMutation = useFilesDownloadMutation()
  const jump = useJumpToMessageState({
    urlMessageId: props.highlightedMessageId,
    messagesById,
    hasMoreMessages: props.hasMoreMessages,
    isLoadingOlder: props.isLoadingOlder,
    isLoadingMessages: props.isLoadingMessages ?? false,
  })
  const ui = useThreadLocalUiState(
    conversation.id,
    messagesById,
    replyParentsById
  )

  const seenCountByMessageId = React.useMemo(
    () => buildSeenCountMap(conversation.raw.members, currentUserId),
    [conversation.raw.members, currentUserId]
  )

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <ChatThreadHeader
        conversation={conversation}
        typingLabel={props.typingLabel}
        showBackButton={props.showBackButton ?? false}
        onBack={props.onBack}
        onOpenPinned={props.onOpenPinned}
        onOpenSearch={props.onOpenSearch}
        onOpenDetails={props.onOpenDetails}
        onRestoreChannel={props.onRestoreChannel}
      />

      <div className="min-h-0 flex-1">
        <ChatMessagesViewport
          conversation={conversation}
          messages={props.messages}
          messagesById={messagesById}
          replyParentsById={replyParentsById}
          currentUserId={currentUserId}
          isMobile={isMobile}
          highlightedMessageId={jump.activeTargetId}
          targetNonce={jump.targetNonce}
          editingMessageId={ui.editingMessageId}
          hasMoreMessages={props.hasMoreMessages}
          isLoadingOlder={props.isLoadingOlder}
          isLoadingMessages={props.isLoadingMessages ?? false}
          seenCountByMessageId={seenCountByMessageId}
          getUserSummary={getUserSummary}
          onLoadOlder={props.onLoadOlder}
          onToggleReaction={props.onToggleReaction}
          onReplyMessage={ui.handleStartReply}
          onJumpToMessage={jump.jumpToMessage}
          onOpenMobileMenu={ui.setMobileMenuMessage}
          onCancelExternalEdit={() => ui.setEditingMessageId(null)}
          onEditMessage={props.onEditMessage}
          onDeleteMessage={props.onDeleteMessage}
          onTogglePin={props.onTogglePin}
          onPreviewAttachment={ui.handlePreviewAttachment}
        />
      </div>

      {props.typingLabel && (
        <div className="animate-pulse px-4 py-1 text-xs font-medium text-muted-foreground">
          {props.typingLabel}
        </div>
      )}

      <Separator />

      <ThreadComposerSection
        props={props}
        replyingTo={ui.replyingTo}
        onClearReply={() => ui.setReplyingTo(null)}
      />

      <ChatThreadOverlays
        conversation={conversation}
        currentUserId={currentUserId}
        liveMobileMessage={ui.liveMobileMessage}
        previewFile={ui.previewFile}
        onCloseMobileMenu={() => ui.setMobileMenuMessage(null)}
        onClosePreview={() => ui.setPreviewFile(null)}
        onToggleReaction={props.onToggleReaction}
        onReply={ui.handleStartReply}
        onTogglePin={props.onTogglePin}
        onStartEdit={(msg) => ui.setEditingMessageId(msg.id)}
        onDelete={props.onDeleteMessage}
        onDownloadFile={(file) => fileDownloadMutation.mutate(file)}
      />
    </div>
  )
}
