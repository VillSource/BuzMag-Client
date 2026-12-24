import * as React from "react"
import { toPreviewableFileAsset } from "@/hooks/use-chat-attachments"
import type {
  NormalizedChatAttachment,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

export function useThreadLocalUiState(
  channelId: string,
  messagesById: Map<string, NormalizedChatMessage>,
  replyParentsById: Map<string, NormalizedChatMessage>
) {
  const [previewAttachment, setPreviewAttachment] =
    React.useState<NormalizedChatAttachment | null>(null)
  const [replyingTo, setReplyingTo] =
    React.useState<NormalizedChatMessage | null>(null)
  const [mobileMenuMessage, setMobileMenuMessage] =
    React.useState<NormalizedChatMessage | null>(null)
  const [editingMessageId, setEditingMessageId] = React.useState<string | null>(
    null
  )
  const [pendingDeleteId, setPendingDeleteId] = React.useState<string | null>(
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

  const previewFile = React.useMemo(
    () =>
      previewAttachment
        ? toPreviewableFileAsset(previewAttachment, channelId)
        : null,
    [channelId, previewAttachment]
  )

  const handleStartEdit = React.useCallback(
    (msg: NormalizedChatMessage) => setEditingMessageId(msg.id),
    []
  )
  const handleCancelEdit = React.useCallback(() => setEditingMessageId(null), [])

  return {
    previewAttachment,
    previewFile,
    setPreviewAttachment,
    replyingTo: replyingTo
      ? (messagesById.get(replyingTo.id) ?? replyingTo)
      : null,
    setReplyingTo,
    setMobileMenuMessage,
    liveMobileMessage: mobileMenuMessage
      ? (messagesById.get(mobileMenuMessage.id) ?? mobileMenuMessage)
      : null,
    editingMessageId,
    setEditingMessageId,
    handleStartEdit,
    handleCancelEdit,
    pendingDeleteId,
    setPendingDeleteId,
    handleStartReply,
  }
}
