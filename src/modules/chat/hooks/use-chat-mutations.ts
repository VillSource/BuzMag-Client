import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CreateChannelCommand } from '@/core/api/generated/types/CreateChannelCommand';
import type { SendMessageAttachmentInput } from '@/core/api/generated/types/SendMessageAttachmentInput';
import type { UpdateChannelBody } from '@/core/api/generated/types/UpdateChannelBody';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { chatService } from '@/modules/chat/api/chat-service';
import {
  chatQueryKeys,
  useChatInvalidate,
  useChatScope,
} from '@/modules/chat/hooks/use-chat-scope';
import type { ChatMessage } from '@/modules/chat/types/chat.types';
import {
  patchChannelInListCache,
  removePendingMessageFromCache,
  updateMessageInInfiniteCache,
  upsertMessageInInfiniteCache,
} from '@/modules/chat/utils/chat-cache-helpers';

function useImpersonationGuard() {
  const { t } = useTranslation();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));

  return () => {
    if (isImpersonating) {
      toast.error(t('chat.impersonationBanner'));
      return true;
    }
    return false;
  };
}

export function useCreateChannelMutation() {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (body: CreateChannelCommand) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.createChannel(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        body,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.myChannels(scope) });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateChannelMutation(channelId: string) {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (body: UpdateChannelBody) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.updateChannel(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        channelId,
        body,
      );
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(chatQueryKeys.channelDetail(scope, channelId), updated);
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.myChannels(scope) });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useArchiveChannelMutation() {
  const scope = useChatScope();
  const invalidate = useChatInvalidate();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (channelId: string) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.archiveChannel(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        channelId,
      );
    },
    onSuccess: () => {
      void invalidate('/api/v1/chat');
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useRestoreChannelMutation() {
  const scope = useChatScope();
  const invalidate = useChatInvalidate();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (channelId: string) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.restoreChannel(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        channelId,
      );
    },
    onSuccess: () => {
      void invalidate('/api/v1/chat');
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useFindOrCreateDmMutation() {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (userIds: string[]) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.findOrCreateDm(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        { userIds },
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.myChannels(scope) });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useAddChannelMembersMutation() {
  const scope = useChatScope();
  const invalidate = useChatInvalidate();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (params: { channelId: string; userIds: string[] }) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.addChannelMembers(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        params.channelId,
        { userIds: params.userIds },
      );
    },
    onSuccess: () => {
      void invalidate('/api/v1/chat');
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useRemoveChannelMemberMutation() {
  const scope = useChatScope();
  const invalidate = useChatInvalidate();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (params: { channelId: string; userId: string }) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.removeChannelMember(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        params.channelId,
        params.userId,
      );
    },
    onSuccess: () => {
      void invalidate('/api/v1/chat');
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useMarkChannelReadMutation() {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));

  return useMutation({
    mutationFn: async (params: { channelId: string; messageId: string }) => {
      if (isImpersonating) return;
      return chatService.markChannelRead(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        params.channelId,
        params.messageId,
      );
    },
    onSuccess: (_data, vars) => {
      if (isImpersonating) return;
      patchChannelInListCache(queryClient, scope, vars.channelId, (ch) => ({
        ...ch,
        unreadCount: 0,
        lastReadMessageId: vars.messageId,
      }));
    },
  });
}

export function useSendMessageMutation() {
  const { t } = useTranslation();
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (params: {
      channelId: string;
      body: string;
      parentMessageId: string | null;
      attachments: SendMessageAttachmentInput[];
      clientTempId: string;
    }) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.sendMessage(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        params.channelId,
        {
          body: params.body || null,
          parentMessageId: params.parentMessageId,
          attachments: params.attachments.length > 0 ? params.attachments : null,
        },
      );
    },
    onMutate: async (vars) => {
      const targetKey = vars.parentMessageId
        ? chatQueryKeys.messageReplies(scope, vars.parentMessageId)
        : chatQueryKeys.channelMessages(scope, vars.channelId);

      const optimistic: ChatMessage = {
        id: vars.clientTempId,
        clientTempId: vars.clientTempId,
        channelId: vars.channelId,
        parentMessageId: vars.parentMessageId,
        authorUserId: scope.effectiveUserId,
        body: vars.body,
        attachments: vars.attachments.map((att) => ({
          fileAssetId: att.fileAssetId,
          url: att.url,
          contentType: att.contentType,
          fileName: att.fileName,
          sizeBytes: Number(att.sizeBytes) || 0,
        })),
        reactions: [],
        isPinned: false,
        pinnedAtUtc: null,
        pinnedByUserId: null,
        isEdited: false,
        editedAtUtc: null,
        isDeleted: false,
        deletedAtUtc: null,
        replyCount: 0,
        lastReplyAt: null,
        createdAtUtc: new Date().toISOString(),
        status: 'sending',
      };

      upsertMessageInInfiniteCache(queryClient, targetKey, optimistic);
      return { targetKey, clientTempId: vars.clientTempId };
    },
    onSuccess: (serverMessage, vars, ctx) => {
      if (!ctx) return;
      const resolvedBody = serverMessage.body || vars.body;
      const resolvedAttachments =
        serverMessage.attachments.length > 0
          ? serverMessage.attachments
          : vars.attachments.map((att) => ({
              fileAssetId: att.fileAssetId,
              url: att.url,
              contentType: att.contentType,
              fileName: att.fileName,
              sizeBytes: Number(att.sizeBytes) || 0,
            }));

      upsertMessageInInfiniteCache(queryClient, ctx.targetKey, {
        ...serverMessage,
        id: serverMessage.id || vars.clientTempId,
        channelId: serverMessage.channelId || vars.channelId,
        authorUserId: serverMessage.authorUserId || scope.effectiveUserId,
        body: resolvedBody,
        attachments: resolvedAttachments,
        clientTempId: vars.clientTempId,
        status: 'sent',
      });
      if (!vars.parentMessageId) {
        patchChannelInListCache(queryClient, scope, vars.channelId, (ch) => ({
          ...ch,
          lastMessageAt: serverMessage.createdAtUtc,
          lastMessagePreview:
            resolvedBody || resolvedAttachments[0]?.fileName || 'Attachment',
          unreadCount: 0,
          lastReadMessageId: serverMessage.id || ch.lastReadMessageId,
        }));
      }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) {
        removePendingMessageFromCache(queryClient, ctx.targetKey, ctx.clientTempId);
      }
      toast.error(t('chat.sendFailed'));
    },
  });
}

export function useUpdateMessageMutation(channelId: string, parentMessageId?: string | null) {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (params: { messageId: string; body: string }) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.updateMessage(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        params.messageId,
        params.body,
      );
    },
    onSuccess: (updated, vars) => {
      const msgKey = chatQueryKeys.channelMessages(scope, channelId);
      updateMessageInInfiniteCache(queryClient, msgKey, vars.messageId, (m) => ({
        ...m,
        body: updated.body || vars.body,
        isEdited: true,
        editedAtUtc: updated.editedAtUtc ?? new Date().toISOString(),
      }));
      if (parentMessageId) {
        const replyKey = chatQueryKeys.messageReplies(scope, parentMessageId);
        updateMessageInInfiniteCache(queryClient, replyKey, vars.messageId, (m) => ({
          ...m,
          body: updated.body || vars.body,
          isEdited: true,
          editedAtUtc: updated.editedAtUtc ?? new Date().toISOString(),
        }));
      }
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeleteMessageMutation(channelId: string, parentMessageId?: string | null) {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (messageId: string) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      return chatService.deleteMessage(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId },
        messageId,
      );
    },
    onSuccess: (_data, messageId) => {
      const markDeleted = (m: ChatMessage): ChatMessage => ({
        ...m,
        isDeleted: true,
        deletedAtUtc: new Date().toISOString(),
        body: '',
        attachments: [],
      });
      updateMessageInInfiniteCache(
        queryClient,
        chatQueryKeys.channelMessages(scope, channelId),
        messageId,
        markDeleted,
      );
      if (parentMessageId) {
        updateMessageInInfiniteCache(
          queryClient,
          chatQueryKeys.messageReplies(scope, parentMessageId),
          messageId,
          markDeleted,
        );
      }
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.pinnedMessages(scope, channelId) });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useTogglePinMutation(channelId: string) {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (params: { messageId: string; shouldPin: boolean }) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      const ctx = { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId };
      return params.shouldPin
        ? chatService.pinMessage(ctx, params.messageId)
        : chatService.unpinMessage(ctx, params.messageId);
    },
    onSuccess: (_data, vars) => {
      updateMessageInInfiniteCache(
        queryClient,
        chatQueryKeys.channelMessages(scope, channelId),
        vars.messageId,
        (m) => ({
          ...m,
          isPinned: vars.shouldPin,
          pinnedAtUtc: vars.shouldPin ? new Date().toISOString() : null,
          pinnedByUserId: vars.shouldPin ? scope.effectiveUserId : null,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.pinnedMessages(scope, channelId) });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useToggleReactionMutation(channelId: string, parentMessageId?: string | null) {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const checkBlocked = useImpersonationGuard();

  return useMutation({
    mutationFn: async (params: { messageId: string; emoji: string; currentlyReacted: boolean }) => {
      if (checkBlocked()) throw new Error('Read-only impersonation session');
      const ctx = { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId };
      return params.currentlyReacted
        ? chatService.removeReaction(ctx, params.messageId, params.emoji)
        : chatService.addReaction(ctx, params.messageId, params.emoji);
    },
    onMutate: async (vars) => {
      const applyToggle = (m: ChatMessage): ChatMessage => {
        const existing = m.reactions.find((r) => r.emoji === vars.emoji);
        if (vars.currentlyReacted) {
          return {
            ...m,
            reactions: m.reactions
              .map((r) => {
                if (r.emoji !== vars.emoji) return r;
                const userIds = r.userIds.filter((id) => id !== scope.effectiveUserId);
                return {
                  ...r,
                  userIds,
                  count: Math.max(0, r.count - 1),
                  reactedByMe: false,
                };
              })
              .filter((r) => r.count > 0),
          };
        }
        if (existing) {
          return {
            ...m,
            reactions: m.reactions.map((r) =>
              r.emoji === vars.emoji
                ? {
                    ...r,
                    userIds: r.userIds.includes(scope.effectiveUserId)
                      ? r.userIds
                      : [...r.userIds, scope.effectiveUserId],
                    count: r.reactedByMe ? r.count : r.count + 1,
                    reactedByMe: true,
                  }
                : r,
            ),
          };
        }
        return {
          ...m,
          reactions: [
            ...m.reactions,
            {
              emoji: vars.emoji,
              count: 1,
              reactedByMe: true,
              userIds: [scope.effectiveUserId],
            },
          ],
        };
      };

      updateMessageInInfiniteCache(
        queryClient,
        chatQueryKeys.channelMessages(scope, channelId),
        vars.messageId,
        applyToggle,
      );
      if (parentMessageId) {
        updateMessageInInfiniteCache(
          queryClient,
          chatQueryKeys.messageReplies(scope, parentMessageId),
          vars.messageId,
          applyToggle,
        );
      }
    },
    onError: (err) => {
      toast.error(err.message);
      void queryClient.invalidateQueries({
        queryKey: chatQueryKeys.channelMessages(scope, channelId),
      });
    },
  });
}
