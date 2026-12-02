import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { addReaction } from "@/api/generated/clients/chat/addReaction"
import { deleteMessage } from "@/api/generated/clients/chat/deleteMessage"
import { pinMessage } from "@/api/generated/clients/chat/pinMessage"
import { removeReaction } from "@/api/generated/clients/chat/removeReaction"
import { sendMessage } from "@/api/generated/clients/chat/sendMessage"
import { unpinMessage } from "@/api/generated/clients/chat/unpinMessage"
import { updateMessage } from "@/api/generated/clients/chat/updateMessage"
import { useAddReaction } from "@/api/generated/hooks/chat/useAddReaction"
import { useDeleteMessage } from "@/api/generated/hooks/chat/useDeleteMessage"
import { listChannelMessagesQueryKey } from "@/api/generated/hooks/chat/useListChannelMessages"
import { listMessageRepliesQueryKey } from "@/api/generated/hooks/chat/useListMessageReplies"
import { listPinnedMessagesQueryKey } from "@/api/generated/hooks/chat/useListPinnedMessages"
import { usePinMessage } from "@/api/generated/hooks/chat/usePinMessage"
import { useRemoveReaction } from "@/api/generated/hooks/chat/useRemoveReaction"
import { useSendMessage } from "@/api/generated/hooks/chat/useSendMessage"
import { useUnpinMessage } from "@/api/generated/hooks/chat/useUnpinMessage"
import { useUpdateMessage } from "@/api/generated/hooks/chat/useUpdateMessage"
import { toast } from "@/components/ui/toast"
import {
  type AppQueryClient,
  invalidateChannelsCache,
  showChatMutationError,
} from "@/hooks/use-chat-channel-mutations"
import { normalizeChatMessage } from "@/lib/chat/chat-api-parsers"
import { upsertLiveReplyInCache } from "@/lib/chat/chat-cache-updaters"

export function invalidateChannelMessagesCache(
  queryClient: AppQueryClient,
  channelId: string,
  parentMessageId?: string | null
) {
  void queryClient.invalidateQueries({
    queryKey: listChannelMessagesQueryKey({ path: { id: channelId } }),
  })
  void queryClient.invalidateQueries({
    queryKey: listPinnedMessagesQueryKey({ path: { id: channelId } }),
  })
  if (parentMessageId) {
    void queryClient.invalidateQueries({
      queryKey: listMessageRepliesQueryKey({ path: { id: parentMessageId } }),
    })
  } else {
    void queryClient.invalidateQueries({
      queryKey: [{ url: "/api/v1/chat/messages/:id/replies" }],
    })
  }
}

export function useSendChatMessageMutation() {
  const queryClient = useQueryClient()
  return useSendMessage({
    mutation: {
      mutationFn: ({ path, body }) =>
        sendMessage({ path, body, throwOnError: true }).unwrap(),
      onSuccess: (data, vars) => {
        const created = normalizeChatMessage(data)
        if (created?.parentMessageId) {
          upsertLiveReplyInCache(queryClient, created)
        }
        invalidateChannelMessagesCache(
          queryClient,
          vars.path.id,
          vars.body.parentMessageId
        )
        invalidateChannelsCache(queryClient, vars.path.id)
      },
      onError: (err) => showChatMutationError("Failed to send message", err),
    },
  })
}

export function useEditChatMessageMutation(
  channelId: string | undefined,
  parentMessageId?: string | null
) {
  const queryClient = useQueryClient()
  return useUpdateMessage({
    mutation: {
      mutationFn: ({ path, body }) =>
        updateMessage({ path, body, throwOnError: true }).unwrap(),
      onSuccess: () => {
        if (channelId) {
          invalidateChannelMessagesCache(
            queryClient,
            channelId,
            parentMessageId
          )
        }
      },
      onError: (err) => showChatMutationError("Could not edit message", err),
    },
  })
}

export function useDeleteChatMessageMutation(
  channelId: string | undefined,
  parentMessageId?: string | null
) {
  const queryClient = useQueryClient()
  return useDeleteMessage({
    mutation: {
      mutationFn: ({ path }) =>
        deleteMessage({ path, throwOnError: true }).unwrap(),
      onSuccess: () => {
        if (channelId) {
          invalidateChannelMessagesCache(
            queryClient,
            channelId,
            parentMessageId
          )
        }
      },
      onError: (err) => showChatMutationError("Could not delete message", err),
    },
  })
}

export function useTogglePinMessageMutation(channelId: string | undefined) {
  const queryClient = useQueryClient()
  const pinMut = usePinMessage({
    mutation: {
      mutationFn: ({ path }) =>
        pinMessage({ path, throwOnError: true }).unwrap(),
      onSuccess: () => {
        if (channelId) {
          invalidateChannelMessagesCache(queryClient, channelId)
        }
        toast.add({ type: "success", title: "Message pinned" })
      },
      onError: (err) => showChatMutationError("Could not pin message", err),
    },
  })

  const unpinMut = useUnpinMessage({
    mutation: {
      mutationFn: ({ path }) =>
        unpinMessage({ path, throwOnError: true }).unwrap(),
      onSuccess: () => {
        if (channelId) {
          invalidateChannelMessagesCache(queryClient, channelId)
        }
        toast.add({ type: "success", title: "Message unpinned" })
      },
      onError: (err) => showChatMutationError("Could not unpin message", err),
    },
  })

  return { pinMut, unpinMut }
}

export function useToggleReactionMutation(
  channelId: string | undefined,
  parentMessageId?: string | null
) {
  const queryClient = useQueryClient()
  const inFlightRef = React.useRef<Set<string>>(new Set())

  const addMut = useAddReaction({
    mutation: {
      mutationFn: ({ path, body }) =>
        addReaction({ path, body, throwOnError: true }).unwrap(),
      onSuccess: () => {
        if (channelId) {
          invalidateChannelMessagesCache(
            queryClient,
            channelId,
            parentMessageId
          )
        }
      },
      onError: (err) => showChatMutationError("Could not add reaction", err),
    },
  })
  const removeMut = useRemoveReaction({
    mutation: {
      mutationFn: ({ path }) =>
        removeReaction({ path, throwOnError: true }).unwrap(),
      onSuccess: () => {
        if (channelId) {
          invalidateChannelMessagesCache(
            queryClient,
            channelId,
            parentMessageId
          )
        }
      },
      onError: (err) =>
        showChatMutationError("Could not remove reaction", err),
    },
  })

  return {
    toggleReaction: (
      messageId: string,
      emoji: string,
      alreadyReacted: boolean
    ) => {
      const key = `${messageId}:${emoji}`
      if (inFlightRef.current.has(key)) {
        return
      }
      inFlightRef.current.add(key)
      const clear = () => {
        inFlightRef.current.delete(key)
      }
      if (alreadyReacted) {
        removeMut.mutate(
          { path: { id: messageId, emoji } },
          { onSettled: clear }
        )
      } else {
        addMut.mutate(
          { path: { id: messageId }, body: { emoji } },
          { onSettled: clear }
        )
      }
    },
  }
}
