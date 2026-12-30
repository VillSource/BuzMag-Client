import { useQueryClient } from "@tanstack/react-query"
import { addChannelMembers } from "@/api/generated/clients/chat/addChannelMembers"
import { archiveChannel } from "@/api/generated/clients/chat/archiveChannel"
import { createChannel } from "@/api/generated/clients/chat/createChannel"
import { findOrCreateDm } from "@/api/generated/clients/chat/findOrCreateDm"
import { markChannelRead } from "@/api/generated/clients/chat/markChannelRead"
import { removeChannelMember } from "@/api/generated/clients/chat/removeChannelMember"
import { restoreChannel } from "@/api/generated/clients/chat/restoreChannel"
import { updateChannel } from "@/api/generated/clients/chat/updateChannel"
import { useAddChannelMembers } from "@/api/generated/hooks/chat/useAddChannelMembers"
import { useArchiveChannel } from "@/api/generated/hooks/chat/useArchiveChannel"
import { useCreateChannel } from "@/api/generated/hooks/chat/useCreateChannel"
import { useFindOrCreateDm } from "@/api/generated/hooks/chat/useFindOrCreateDm"
import { getChannelByIdQueryKey } from "@/api/generated/hooks/chat/useGetChannelById"
import { useMarkChannelRead } from "@/api/generated/hooks/chat/useMarkChannelRead"
import { useRemoveChannelMember } from "@/api/generated/hooks/chat/useRemoveChannelMember"
import { useRestoreChannel } from "@/api/generated/hooks/chat/useRestoreChannel"
import { useUpdateChannel } from "@/api/generated/hooks/chat/useUpdateChannel"
import { toast } from "@/components/ui/toast"
import { extractChannelId } from "@/lib/chat/chat-api-parsers"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"
import i18n from "@/lib/i18n"

export type AppQueryClient = ReturnType<typeof useQueryClient>

export function invalidateChannelsCache(queryClient: AppQueryClient, channelId?: string) {
  void queryClient.invalidateQueries({
    queryKey: [{ url: "/api/v1/chat/channels" }],
  })
  void queryClient.invalidateQueries({
    queryKey: [{ url: "/api/v1/chat/channels/discover" }],
  })
  const id = channelId?.trim()
  if (id) {
    void queryClient.invalidateQueries({
      queryKey: getChannelByIdQueryKey({ path: { id } }),
    })
  }
}

export function showChatMutationError(title: string, error: unknown) {
  toast.add({
    type: "error",
    title,
    description: formatApiErrorMessage(error, i18n.t("chatUi.feedback.tryAgain")),
  })
}

export function useCreateChatChannelMutation(onCreated?: (channelId: string) => void) {
  const queryClient = useQueryClient()
  return useCreateChannel({
    mutation: {
      mutationFn: ({ body }) => createChannel({ body, throwOnError: true }).unwrap(),
      onSuccess: (raw) => {
        const id = extractChannelId(raw)
        invalidateChannelsCache(queryClient, id ?? undefined)
        if (!id) {
          toast.add({
            type: "error",
            title: i18n.t("chatUi.feedback.channelCreatedOpenFailed"),
            description: i18n.t("chatUi.feedback.refreshChannelListHint"),
          })
          return
        }
        toast.add({ type: "success", title: i18n.t("chatUi.feedback.channelCreated") })
        onCreated?.(id)
      },
      onError: (err) => showChatMutationError(i18n.t("chatUi.feedback.channelCreateFailed"), err),
    },
  })
}

export function useFindOrCreateDmChannelMutation(onReady?: (channelId: string) => void) {
  const queryClient = useQueryClient()
  return useFindOrCreateDm({
    mutation: {
      mutationFn: ({ body }) => findOrCreateDm({ body, throwOnError: true }).unwrap(),
      onSuccess: (raw) => {
        const id = extractChannelId(raw)
        invalidateChannelsCache(queryClient, id ?? undefined)
        if (!id) {
          toast.add({
            type: "error",
            title: i18n.t("chatUi.feedback.dmOpenFailed"),
            description: i18n.t("chatUi.feedback.missingConversationId"),
          })
          return
        }
        onReady?.(id)
      },
      onError: (err) => showChatMutationError(i18n.t("chatUi.feedback.dmStartFailed"), err),
    },
  })
}

export function useUpdateChatChannelMutation() {
  const queryClient = useQueryClient()
  return useUpdateChannel({
    mutation: {
      mutationFn: ({ path, body }) => updateChannel({ path, body, throwOnError: true }).unwrap(),
      onSuccess: (_data, vars) => {
        invalidateChannelsCache(queryClient, vars.path.id)
        toast.add({ type: "success", title: i18n.t("chatUi.feedback.channelUpdated") })
      },
      onError: (err) => showChatMutationError(i18n.t("chatUi.feedback.channelUpdateFailed"), err),
    },
  })
}

export function useArchiveChatChannelMutation(onArchived?: () => void) {
  const queryClient = useQueryClient()
  return useArchiveChannel({
    mutation: {
      mutationFn: ({ path }) => archiveChannel({ path, throwOnError: true }).unwrap(),
      onSuccess: (_data, vars) => {
        invalidateChannelsCache(queryClient, vars.path.id)
        toast.add({ type: "success", title: i18n.t("chatUi.feedback.channelArchived") })
        onArchived?.()
      },
      onError: (err) => showChatMutationError(i18n.t("chatUi.feedback.channelArchiveFailed"), err),
    },
  })
}

export function useRestoreChatChannelMutation() {
  const queryClient = useQueryClient()
  return useRestoreChannel({
    mutation: {
      mutationFn: ({ path }) => restoreChannel({ path, throwOnError: true }).unwrap(),
      onSuccess: (_data, vars) => {
        invalidateChannelsCache(queryClient, vars.path.id)
        toast.add({ type: "success", title: i18n.t("chatUi.feedback.channelRestored") })
      },
      onError: (err) => showChatMutationError(i18n.t("chatUi.feedback.channelRestoreFailed"), err),
    },
  })
}

export function useAddChatMembersMutation(
  onJoinedOrAdded?: (channelId: string) => void,
  messages?: { errorTitle?: string; successTitle?: string }
) {
  const queryClient = useQueryClient()
  return useAddChannelMembers({
    mutation: {
      mutationFn: ({ path, body }) =>
        addChannelMembers({ path, body, throwOnError: true }).unwrap(),
      onSuccess: (_data, vars) => {
        invalidateChannelsCache(queryClient, vars.path.id)
        if (messages?.successTitle) {
          toast.add({ type: "success", title: messages.successTitle })
        }
        onJoinedOrAdded?.(vars.path.id)
      },
      onError: (err) =>
        showChatMutationError(
          messages?.errorTitle ?? i18n.t("chatUi.feedback.addMembersFailed"),
          err
        ),
    },
  })
}

export function useRemoveChatMemberMutation(
  onRemoved?: () => void,
  messages?: { errorTitle?: string; successTitle?: string }
) {
  const queryClient = useQueryClient()
  return useRemoveChannelMember({
    mutation: {
      mutationFn: ({ path }) => removeChannelMember({ path, throwOnError: true }).unwrap(),
      onSuccess: (_data, vars) => {
        invalidateChannelsCache(queryClient, vars.path.id)
        if (messages?.successTitle) {
          toast.add({ type: "success", title: messages.successTitle })
        }
        onRemoved?.()
      },
      onError: (err) =>
        showChatMutationError(
          messages?.errorTitle ?? i18n.t("chatUi.feedback.removeMemberFailed"),
          err
        ),
    },
  })
}

export function useMarkChatChannelReadMutation() {
  const queryClient = useQueryClient()
  return useMarkChannelRead({
    mutation: {
      mutationFn: ({ path, body }) => markChannelRead({ path, body, throwOnError: true }).unwrap(),
      onSuccess: (_data, vars) => {
        invalidateChannelsCache(queryClient, vars.path.id)
      },
    },
  })
}
