import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { chatAdapter } from "@/adapters"
import type { SendMessageInput } from "@/adapters/chat-adapter"

export const chatQueryKeys = {
  conversations: ["chat", "conversations"] as const,
  messages: (conversationId: string) =>
    ["chat", "messages", conversationId] as const,
}

export function useChatConversationsQuery() {
  return useQuery({
    queryKey: chatQueryKeys.conversations,
    queryFn: () => chatAdapter.getConversations(),
  })
}

export function useChatMessagesQuery(conversationId: string | undefined) {
  return useQuery({
    queryKey: chatQueryKeys.messages(conversationId ?? ""),
    queryFn: () => chatAdapter.getMessages(conversationId ?? ""),
    enabled: Boolean(conversationId),
  })
}

export function useSendMessageMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SendMessageInput) => chatAdapter.sendMessage(input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: chatQueryKeys.messages(variables.conversationId),
      })
      void queryClient.invalidateQueries({
        queryKey: chatQueryKeys.conversations,
      })
    },
  })
}

export function useMarkConversationReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (conversationId: string) =>
      chatAdapter.markConversationRead(conversationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: chatQueryKeys.conversations,
      })
    },
  })
}
