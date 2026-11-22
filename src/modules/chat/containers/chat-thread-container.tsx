import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { ChatThreadPanelView } from '@/modules/chat/components/chat-thread-panel-view';
import { ChatAttachmentContainer } from '@/modules/chat/containers/chat-attachment-container';
import { useChatAttachments } from '@/modules/chat/hooks/use-chat-attachments';
import { useChatDraft } from '@/modules/chat/hooks/use-chat-draft';
import {
  useSendMessageMutation,
  useTogglePinMutation,
  useToggleReactionMutation,
  useUpdateMessageMutation,
} from '@/modules/chat/hooks/use-chat-mutations';
import {
  useChannelMessagesInfiniteQuery,
  useMessageRepliesInfiniteQuery,
} from '@/modules/chat/hooks/use-chat-queries';
import { useChatScope } from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import type { ChatChannel, ChatConfirmAction } from '@/modules/chat/types/chat.types';
import { flattenMessagePages } from '@/modules/chat/utils/chat-cache-helpers';
import { buildMessageViewModels } from '@/modules/chat/utils/chat-view-models';

interface ChatThreadContainerProps {
  channel: ChatChannel | undefined;
  threadId: string;
  onClose: () => void;
  onRequestConfirm: (action: ChatConfirmAction) => void;
}

export function ChatThreadContainer({
  channel,
  threadId,
  onClose,
  onRequestConfirm,
}: ChatThreadContainerProps) {
  const { t } = useTranslation();
  const scope = useChatScope();
  const ability = useAppAbility();
  const language = useShellConfigStore((state) => state.language);
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));
  const editingMessageId = useChatStore((state) => state.editingMessageId);
  const setEditingMessageId = useChatStore((state) => state.setEditingMessageId);
  const setPreviewAttachment = useChatStore((state) => state.setPreviewAttachment);

  const channelId = channel?.id;
  const channelMessagesQuery = useChannelMessagesInfiniteQuery(channelId);
  const repliesQuery = useMessageRepliesInfiniteQuery(threadId);

  const parentMessageRaw = useMemo(() => {
    const all = flattenMessagePages(channelMessagesQuery.data);
    return all.find((m) => m.id === threadId) ?? null;
  }, [channelMessagesQuery.data, threadId]);

  const repliesRaw = useMemo(
    () => flattenMessagePages(repliesQuery.data),
    [repliesQuery.data],
  );

  const userIds = useMemo(() => {
    const ids: string[] = [];
    if (parentMessageRaw?.authorUserId) ids.push(parentMessageRaw.authorUserId);
    for (const r of repliesRaw) {
      if (r.authorUserId) ids.push(r.authorUserId);
    }
    return ids;
  }, [parentMessageRaw, repliesRaw]);

  const { getUser } = useResolveUsers(userIds);

  const canModerate =
    !isImpersonating &&
    (ability.can('manage', 'Chat') ||
      channel?.currentUserRole === 'owner' ||
      channel?.currentUserRole === 'admin' ||
      channel?.currentUserRole === 'moderator');

  const parentVM = useMemo(() => {
    if (!parentMessageRaw) return null;
    return (
      buildMessageViewModels({
        messages: [parentMessageRaw],
        channel,
        currentUserId: scope.effectiveUserId,
        language,
        todayLabel: t('common.today'),
        yesterdayLabel: t('chat.yesterday'),
        readReceipts: {},
        getUser,
        canModerate,
        isImpersonating,
      })[0] ?? null
    );
  }, [parentMessageRaw, channel, scope.effectiveUserId, language, t, getUser, canModerate, isImpersonating]);

  const replyVMs = useMemo(
    () =>
      buildMessageViewModels({
        messages: repliesRaw,
        channel,
        currentUserId: scope.effectiveUserId,
        language,
        todayLabel: t('common.today'),
        yesterdayLabel: t('chat.yesterday'),
        readReceipts: {},
        getUser,
        canModerate,
        isImpersonating,
      }),
    [repliesRaw, channel, scope.effectiveUserId, language, t, getUser, canModerate, isImpersonating],
  );

  const draft = useChatDraft(channelId, threadId);
  const attachments = useChatAttachments(channelId);
  const sendMutation = useSendMessageMutation();
  const updateMutation = useUpdateMessageMutation(channelId ?? '', threadId);
  const pinMutation = useTogglePinMutation(channelId ?? '');
  const reactionMutation = useToggleReactionMutation(channelId ?? '', threadId);

  const handleSendReply = useCallback(() => {
    if (!channelId || isImpersonating || channel?.isArchived) return;
    const body = draft.value.trim();
    const readyAttachments = attachments.readyInputs;
    if (!body && readyAttachments.length === 0) return;

    const clientTempId = `temp-${crypto.randomUUID()}`;
    draft.clearDraft();
    attachments.clearStaged();

    sendMutation.mutate({
      channelId,
      body,
      parentMessageId: threadId,
      attachments: readyAttachments,
      clientTempId,
    });
  }, [channelId, isImpersonating, channel?.isArchived, draft, attachments, sendMutation, threadId]);

  return (
    <ChatThreadPanelView
      parentMessage={parentVM}
      replies={replyVMs}
      language={language}
      isLoading={repliesQuery.isLoading}
      hasMoreOlder={Boolean(repliesQuery.hasNextPage)}
      isFetchingOlder={repliesQuery.isFetchingNextPage}
      editingMessageId={editingMessageId}
      canWrite={!isImpersonating}
      isArchived={Boolean(channel?.isArchived)}
      composerValue={draft.value}
      onComposerChange={draft.setValue}
      onSendReply={handleSendReply}
      stagedAttachments={attachments.staged}
      onFilesAdded={attachments.addFiles}
      onRemoveStagedAttachment={attachments.removeStaged}
      isSending={sendMutation.isPending}
      renderAttachment={(att) => (
        <ChatAttachmentContainer
          attachment={att}
          onPreview={(target) => setPreviewAttachment(target)}
          onDownload={(target) => void attachments.downloadAttachment(target)}
        />
      )}
      onLoadOlder={() => void repliesQuery.fetchNextPage()}
      onClose={onClose}
      onStartEdit={(id) => setEditingMessageId(id)}
      onCancelEdit={() => setEditingMessageId(null)}
      onSaveEdit={(messageId, body) => {
        updateMutation.mutate({ messageId, body });
        setEditingMessageId(null);
      }}
      onRequestDelete={(messageId) =>
        onRequestConfirm({ kind: 'delete-message', messageId })
      }
      onTogglePin={(messageId, shouldPin) =>
        pinMutation.mutate({ messageId, shouldPin })
      }
      onToggleReaction={(messageId, emoji, currentlyReacted) =>
        reactionMutation.mutate({ messageId, emoji, currentlyReacted })
      }
    />
  );
}
