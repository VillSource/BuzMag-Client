import * as React from "react"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { ChatMessagesViewport } from "@/components/chat/chat-messages-viewport"
import { useThreadLocalUiState } from "@/components/chat/chat-thread-local-state"
import { ChatThreadOverlays } from "@/components/chat/chat-thread-overlays"
import { ThreadComposerSection, ThreadHeaderSection } from "@/components/chat/chat-thread-sections"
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

function ThreadMessagesPane({
  thread,
  jump,
  ui,
  isMobile,
  seenCountByMessageId,
}: Readonly<{
  thread: ChatThreadViewProps
  jump: ReturnType<typeof useJumpToMessageState>
  ui: ReturnType<typeof useThreadLocalUiState>
  isMobile: boolean
  seenCountByMessageId: Map<string, number>
}>) {
  return (
    <div className="min-h-0 flex-1">
      <ChatMessagesViewport
        conversation={thread.conversation}
        messages={thread.messages}
        messagesById={thread.messagesById}
        replyParentsById={thread.replyParentsById}
        currentUserId={thread.currentUserId}
        isMobile={isMobile}
        highlightedMessageId={jump.activeTargetId}
        targetNonce={jump.targetNonce}
        editingMessageId={ui.editingMessageId}
        hasMoreMessages={thread.hasMoreMessages}
        isLoadingOlder={thread.isLoadingOlder}
        olderLoadError={thread.olderLoadError}
        isLoadingMessages={thread.isLoadingMessages ?? false}
        isFetchingMessages={thread.isFetchingMessages}
        isError={thread.isMessagesError}
        isPinning={thread.isPinning}
        isEditingMessage={thread.isEditingMessage}
        seenCountByMessageId={seenCountByMessageId}
        getUserSummary={thread.getUserSummary}
        onRetry={thread.onRetryMessages}
        onLoadOlder={thread.onLoadOlder}
        onToggleReaction={thread.onToggleReaction}
        onReplyMessage={ui.handleStartReply}
        onJumpToMessage={jump.jumpToMessage}
        onOpenMobileMenu={ui.setMobileMenuMessage}
        onStartEdit={ui.handleStartEdit}
        onCancelExternalEdit={ui.handleCancelEdit}
        onEditMessage={thread.onEditMessage}
        onDeleteMessage={ui.setPendingDeleteId}
        onTogglePin={thread.onTogglePin}
        onPreviewAttachment={ui.setPreviewAttachment}
      />
    </div>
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
      <ThreadMessagesPane
        thread={props}
        jump={jump}
        ui={ui}
        isMobile={isMobile}
        seenCountByMessageId={seenCountByMessageId}
      />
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
