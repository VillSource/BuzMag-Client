import * as React from "react"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import {
  useDeleteChatMessageMutation,
  useEditChatMessageMutation,
  useRestoreChatChannelMutation,
  useSendChatMessageMutation,
  useTogglePinMessageMutation,
  useToggleReactionMutation,
} from "@/hooks/use-chat-mutations"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

export function useActiveChannelActions(activeChannelId: string | undefined) {
  const sendMutation = useSendChatMessageMutation()
  const editMutation = useEditChatMessageMutation(activeChannelId)
  const deleteMutation = useDeleteChatMessageMutation(activeChannelId)
  const restoreMutation = useRestoreChatChannelMutation()
  const { pinMut, unpinMut } = useTogglePinMessageMutation(activeChannelId)
  const { toggleReaction } = useToggleReactionMutation(activeChannelId)
  const isPinPending = pinMut.isPending || unpinMut.isPending

  const sendChannelMessage = React.useCallback(
    async (payload: {
      body: string | null
      parentMessageId: string | null
      attachments: SendMessageAttachmentInput[] | null
    }): Promise<boolean> => {
      if (!activeChannelId || sendMutation.isPending) {
        return false
      }
      try {
        await sendMutation.mutateAsync({
          path: { id: activeChannelId },
          body: {
            body: payload.body,
            parentMessageId: payload.parentMessageId,
            attachments: payload.attachments,
          },
        })
        return true
      } catch {
        return false
      }
    },
    [activeChannelId, sendMutation]
  )

  const editMessage = React.useCallback(
    async (id: string, body: string): Promise<boolean> => {
      if (editMutation.isPending) {
        return false
      }
      try {
        await editMutation.mutateAsync({ path: { id }, body: { body } })
        return true
      } catch {
        return false
      }
    },
    [editMutation]
  )

  const deleteMessage = React.useCallback(
    async (id: string): Promise<boolean> => {
      if (deleteMutation.isPending) {
        return false
      }
      try {
        await deleteMutation.mutateAsync({ path: { id } })
        return true
      } catch {
        return false
      }
    },
    [deleteMutation]
  )

  const togglePin = React.useCallback(
    (msg: NormalizedChatMessage) => {
      if (isPinPending) {
        return
      }
      if (msg.isPinned) {
        unpinMut.mutate({ path: { id: msg.id } })
      } else {
        pinMut.mutate({ path: { id: msg.id } })
      }
    },
    [isPinPending, pinMut, unpinMut]
  )

  const restoreChannel = React.useCallback(() => {
    if (activeChannelId && !restoreMutation.isPending) {
      restoreMutation.mutate({ path: { id: activeChannelId } })
    }
  }, [activeChannelId, restoreMutation])

  return {
    isSending: sendMutation.isPending,
    isEditingMessage: editMutation.isPending,
    isDeletingMessage: deleteMutation.isPending,
    isRestoring: restoreMutation.isPending,
    isPinning: isPinPending,
    sendChannelMessage,
    toggleReaction,
    editMessage,
    deleteMessage,
    togglePin,
    restoreChannel,
  }
}
