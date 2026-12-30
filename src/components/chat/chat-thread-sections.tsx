import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThreadHeader } from "@/components/chat/chat-thread-header"
import type {
  ChatUserSummary,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

type MessageMutationResult = Promise<boolean> | boolean | void

function resolveReplyParentId(replyingTo: NormalizedChatMessage | null): string | null {
  return replyingTo ? (replyingTo.parentMessageId ?? replyingTo.id) : null
}

export interface ThreadComposerSectionProps {
  conversation: ResolvedChatConversation
  isSending?: boolean
  mentionableUsers: ChatUserSummary[]
  getUserSummary: (userId: string) => ChatUserSummary
  onTyping: () => void
  onSendMessage: (payload: {
    body: string | null
    parentMessageId: string | null
    attachments: SendMessageAttachmentInput[] | null
  }) => MessageMutationResult
  replyingTo: NormalizedChatMessage | null
  onClearReply: () => void
}

export function ThreadComposerSection(props: Readonly<ThreadComposerSectionProps>) {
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

export interface ThreadHeaderSectionProps {
  conversation: ResolvedChatConversation
  typingLabel: string | null
  showBackButton?: boolean
  isLoadingMessages?: boolean
  isFetchingMessages?: boolean
  isRestoring?: boolean
  onBack?: () => void
  onOpenPinned: () => void
  onOpenSearch: () => void
  onOpenDetails: () => void
  onRestoreChannel?: () => void
}

export function ThreadHeaderSection(props: Readonly<ThreadHeaderSectionProps>) {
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
