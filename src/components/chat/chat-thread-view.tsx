import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatMessagesViewport } from "@/components/chat/chat-messages-viewport"
import { ChatThreadHeader } from "@/components/chat/chat-thread-header"
import { useThreadLocalUiState } from "@/components/chat/chat-thread-local-state"
import { ChatThreadOverlays } from "@/components/chat/chat-thread-overlays"
import { Separator } from "@/components/ui/separator"
import { useDownloadChatAttachmentMutation } from "@/hooks/use-chat-attachments"
import { useIsMobile } from "@/hooks/use-mobile"
import { buildSeenCountMap, useJumpToMessageState } from "@/lib/chat/chat-thread-grouping"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

type MessageMutationResult = Promise<boolean> | boolean | void

export interface ChatThreadViewProps {
  conversation: ResolvedChatConversation
  messages: NormalizedChatMessage[]
  messagesById: Map<string, NormalizedChatMessage>
  replyParentsById: Map<string, NormalizedChatMessage>
  currentUserId: string
  highlightedMessageId?: string
  urlJumpNonce?: number
  typingLabel: string | null
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  olderLoadError?: boolean
  isLoadingMessages?: boolean
  isFetchingMessages?: boolean
  isMessagesError?: boolean
  isSending?: boolean
  isEditingMessage?: boolean
  isDeletingMessage?: boolean
  isRestoring?: boolean
  isPinning?: boolean
  showBackButton?: boolean
  mentionableUsers: ChatUserSummary[]
  getUserSummary: (userId: string) => ChatUserSummary
  onBack?: () => void
  onRetryMessages?: () => void
  onClearUrlMessageId?: () => void
  onLoadOlder: (targetMessageId?: string) => void
  onTyping: () => void
  onSendMessage: (payload: {
    body: string | null
    parentMessageId: string | null
    attachments: SendMessageAttachmentInput[] | null
  }) => MessageMutationResult
  onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
  onEditMessage: (messageId: string, body: string) => MessageMutationResult
  onDeleteMessage: (messageId: string) => MessageMutationResult
  onTogglePin: (message: NormalizedChatMessage) => void
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}

function resolveReplyParentId(replyingTo: NormalizedChatMessage | null): string | null {
  return replyingTo ? (replyingTo.parentMessageId ?? replyingTo.id) : null
}

type ThreadComposerProps = Pick<
  ChatThreadViewProps,
  | "conversation"
  | "isSending"
  | "mentionableUsers"
  | "getUserSummary"
  | "onTyping"
  | "onSendMessage"
> & { replyingTo: NormalizedChatMessage | null; onClearReply: () => void }

function ThreadComposerSection(props: Readonly<ThreadComposerProps>) {
  const { t } = useTranslation()
  const { conversation, getUserSummary, replyingTo, onClearReply } = props
  return (
    <ChatComposer
      channelId={conversation.id}
      placeholder={
        conversation.isArchived
          ? t("chatExtra.text.archivedChannel")
          : t("chatExtra.text.messagePlaceholder", { title: conversation.title })
      }
      disabled={conversation.isArchived}
      isSending={props.isSending ?? false}
      mentionableUsers={props.mentionableUsers}
      replyingTo={
        replyingTo
          ? { message: replyingTo, authorName: getUserSummary(replyingTo.authorUserId).name }
          : null
      }
      onCancelReply={onClearReply}
      onTyping={props.onTyping}
      onSendMessage={async ({ body, attachments }) => {
        const ok = await props.onSendMessage({
          body,
          parentMessageId: resolveReplyParentId(replyingTo),
          attachments,
        })
        if (ok !== false) onClearReply()
        return ok !== false
      }}
    />
  )
}

type ThreadHeaderProps = Pick<
  ChatThreadViewProps,
  | "conversation"
  | "typingLabel"
  | "showBackButton"
  | "isLoadingMessages"
  | "isFetchingMessages"
  | "isRestoring"
  | "onBack"
  | "onOpenPinned"
  | "onOpenSearch"
  | "onOpenDetails"
  | "onRestoreChannel"
>

function ThreadHeaderSection(props: Readonly<ThreadHeaderProps>) {
  const { t } = useTranslation()
  const isLoading = Boolean(props.isLoadingMessages || props.isFetchingMessages)
  const loadingLabel = props.isLoadingMessages
    ? t("chat.loadingMessages")
    : t("chatExtra.text.syncingMessages")
  return (
    <ChatThreadHeader
      conversation={props.conversation}
      typingLabel={props.typingLabel}
      showBackButton={props.showBackButton ?? false}
      isLoading={isLoading}
      loadingLabel={loadingLabel}
      isRestoring={props.isRestoring}
      onBack={props.onBack}
      onOpenPinned={props.onOpenPinned}
      onOpenSearch={props.onOpenSearch}
      onOpenDetails={props.onOpenDetails}
      onRestoreChannel={props.onRestoreChannel}
    />
  )
}

export function ChatThreadView(props: Readonly<ChatThreadViewProps>) {
  const { conversation, currentUserId, messagesById, replyParentsById } = props
  const isMobile = useIsMobile()
  const attachmentDownloadMutation = useDownloadChatAttachmentMutation()
  const jump = useJumpToMessageState({
    urlMessageId: props.highlightedMessageId,
    urlJumpNonce: props.urlJumpNonce,
    messagesById,
    hasMoreMessages: props.hasMoreMessages,
    isLoadingOlder: props.isLoadingOlder,
    isLoadingMessages: props.isLoadingMessages ?? false,
    onClearUrlMessageId: props.onClearUrlMessageId,
  })
  const ui = useThreadLocalUiState(conversation.id, messagesById, replyParentsById)
  const seenCountByMessageId = React.useMemo(
    () => buildSeenCountMap(conversation.raw.members, currentUserId),
    [conversation.raw.members, currentUserId]
  )
  const handleConfirmDelete = async (id: string) => {
    if ((await props.onDeleteMessage(id)) !== false) {
      ui.setPendingDeleteId(null)
    }
  }
  const handleDownloadPreview = () => {
    if (ui.previewAttachment && !attachmentDownloadMutation.isPending) {
      attachmentDownloadMutation.mutate(ui.previewAttachment)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <ThreadHeaderSection
        conversation={conversation}
        typingLabel={props.typingLabel}
        showBackButton={props.showBackButton}
        isLoadingMessages={props.isLoadingMessages}
        isFetchingMessages={props.isFetchingMessages}
        isRestoring={props.isRestoring}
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
          olderLoadError={props.olderLoadError}
          isLoadingMessages={props.isLoadingMessages ?? false}
          isFetchingMessages={props.isFetchingMessages}
          isError={props.isMessagesError}
          isPinning={props.isPinning}
          isEditingMessage={props.isEditingMessage}
          seenCountByMessageId={seenCountByMessageId}
          getUserSummary={props.getUserSummary}
          onRetry={props.onRetryMessages}
          onLoadOlder={props.onLoadOlder}
          onToggleReaction={props.onToggleReaction}
          onReplyMessage={ui.handleStartReply}
          onJumpToMessage={jump.jumpToMessage}
          onOpenMobileMenu={ui.setMobileMenuMessage}
          onStartEdit={ui.handleStartEdit}
          onCancelExternalEdit={ui.handleCancelEdit}
          onEditMessage={props.onEditMessage}
          onDeleteMessage={ui.setPendingDeleteId}
          onTogglePin={props.onTogglePin}
          onPreviewAttachment={ui.setPreviewAttachment}
        />
      </div>
      <Separator />
      <ThreadComposerSection
        conversation={conversation}
        isSending={props.isSending}
        mentionableUsers={props.mentionableUsers}
        getUserSummary={props.getUserSummary}
        onTyping={props.onTyping}
        onSendMessage={props.onSendMessage}
        replyingTo={ui.replyingTo}
        onClearReply={() => ui.setReplyingTo(null)}
      />
      <ChatThreadOverlays
        conversation={conversation}
        currentUserId={currentUserId}
        liveMobileMessage={ui.liveMobileMessage}
        previewFile={ui.previewFile}
        pendingDeleteId={ui.pendingDeleteId}
        isPinning={props.isPinning}
        isDeletingMessage={props.isDeletingMessage}
        isDownloadingPreview={attachmentDownloadMutation.isPending}
        onCloseMobileMenu={() => ui.setMobileMenuMessage(null)}
        onClosePreview={() => ui.setPreviewAttachment(null)}
        onCloseDeleteConfirm={() => ui.setPendingDeleteId(null)}
        onToggleReaction={props.onToggleReaction}
        onReply={ui.handleStartReply}
        onTogglePin={props.onTogglePin}
        onStartEdit={(msg) => ui.setEditingMessageId(msg.id)}
        onRequestDelete={(id) => ui.setPendingDeleteId(id)}
        onConfirmDelete={handleConfirmDelete}
        onDownloadFile={handleDownloadPreview}
      />
    </div>
  )
}
