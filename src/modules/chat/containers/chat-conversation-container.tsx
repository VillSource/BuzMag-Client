import { useCallback, useEffect, useMemo, useRef } from 'react';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { usePresenceLookup } from '@/core/realtime/use-realtime-activity';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { ChatComposerView } from '@/modules/chat/components/chat-composer-view';
import { ChatEmptyState } from '@/modules/chat/components/chat-empty-state';
import { ChatHeaderView } from '@/modules/chat/components/chat-header-view';
import { ChatMessageListView } from '@/modules/chat/components/chat-message-list-view';
import { ChatAttachmentContainer } from '@/modules/chat/containers/chat-attachment-container';
import { useChatAttachments } from '@/modules/chat/hooks/use-chat-attachments';
import { useChatDraft } from '@/modules/chat/hooks/use-chat-draft';
import {
  useMarkChannelReadMutation,
  useRestoreChannelMutation,
  useSendMessageMutation,
  useTogglePinMutation,
  useToggleReactionMutation,
  useUpdateMessageMutation,
} from '@/modules/chat/hooks/use-chat-mutations';
import {
  useChannelDetailQuery,
  useChannelMessagesInfiniteQuery,
} from '@/modules/chat/hooks/use-chat-queries';
import { useChatScope } from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import type {
  ChatChannel,
  ChatConfirmAction,
  ChatRightPanelMode,
} from '@/modules/chat/types/chat.types';
import { flattenMessagePages } from '@/modules/chat/utils/chat-cache-helpers';
import {
  buildMessageViewModels,
  resolveChannelDisplay,
} from '@/modules/chat/utils/chat-view-models';

const EMPTY_RECEIPTS: Record<string, string> = {};
const EMPTY_TYPING: Array<{ userId: string; expiresAt: number }> = [];

interface ChatConversationContainerProps {
  channelId: string | undefined;
  fallbackChannel: ChatChannel | undefined;
  activePanel: ChatRightPanelMode | undefined;
  onTogglePanel: (panel: ChatRightPanelMode) => void;
  onOpenThread: (messageId: string) => void;
  onMobileBack: () => void;
  onNotifyTyping: (channelId: string) => void;
  onRequestConfirm: (action: ChatConfirmAction) => void;
}

export function ChatConversationContainer({
  channelId,
  fallbackChannel,
  activePanel,
  onTogglePanel,
  onOpenThread,
  onMobileBack,
  onNotifyTyping,
  onRequestConfirm,
}: ChatConversationContainerProps) {
  const { t } = useTranslation();
  const scope = useChatScope();
  const ability = useAppAbility();
  const language = useShellConfigStore((state) => state.language);
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));

  const editingMessageId = useChatStore((state) => state.editingMessageId);
  const setEditingMessageId = useChatStore((state) => state.setEditingMessageId);
  const setPreviewAttachment = useChatStore((state) => state.setPreviewAttachment);
  const readReceipts = useChatStore((state) =>
    channelId ? state.readReceiptsByChannel[channelId] ?? EMPTY_RECEIPTS : EMPTY_RECEIPTS,
  );
  const typingEntries = useChatStore((state) =>
    channelId ? state.typingByChannel[channelId] ?? EMPTY_TYPING : EMPTY_TYPING,
  );

  const detailQuery = useChannelDetailQuery(channelId);
  const messagesQuery = useChannelMessagesInfiniteQuery(channelId);

  const channel = detailQuery.data ?? fallbackChannel;
  const rawMessages = useMemo(
    () => flattenMessagePages(messagesQuery.data),
    [messagesQuery.data],
  );

  // Collect all userIds needing name/avatar/presence resolution
  const userIdsToResolve = useMemo(() => {
    const ids: string[] = [];
    if (channel) {
      for (const uid of channel.memberUserIds) ids.push(uid);
      for (const m of channel.members) ids.push(m.userId);
    }
    for (const msg of rawMessages) {
      if (msg.authorUserId) ids.push(msg.authorUserId);
      if (msg.pinnedByUserId) ids.push(msg.pinnedByUserId);
    }
    for (const uid of Object.keys(readReceipts)) ids.push(uid);
    for (const entry of typingEntries) ids.push(entry.userId);
    return ids;
  }, [channel, rawMessages, readReceipts, typingEntries]);

  const { getUser } = useResolveUsers(userIdsToResolve);
  const presenceByUserId = usePresenceLookup(
    channel?.isDirectMessage ? channel.memberUserIds : [],
  );

  const channelDisplay = useMemo(() => {
    if (!channel) return null;
    return resolveChannelDisplay(
      channel,
      scope.effectiveUserId,
      getUser,
      presenceByUserId,
    );
  }, [channel, scope.effectiveUserId, getUser, presenceByUserId]);

  const canModerate =
    !isImpersonating &&
    (ability.can('manage', 'Chat') ||
      channel?.currentUserRole === 'owner' ||
      channel?.currentUserRole === 'admin' ||
      channel?.currentUserRole === 'moderator');

  const messageVMs = useMemo(
    () =>
      buildMessageViewModels({
        messages: rawMessages,
        channel,
        currentUserId: scope.effectiveUserId,
        language,
        todayLabel: t('common.today'),
        yesterdayLabel: t('chat.yesterday'),
        readReceipts,
        getUser,
        canModerate,
        isImpersonating,
      }),
    [
      rawMessages,
      channel,
      scope.effectiveUserId,
      language,
      t,
      readReceipts,
      getUser,
      canModerate,
      isImpersonating,
    ],
  );

  const typingLabel = useMemo(() => {
    const now = Date.now();
    const activeNames = typingEntries
      .filter((e) => e.expiresAt > now && e.userId !== scope.effectiveUserId)
      .map((e) => getUser(e.userId).displayName);

    if (activeNames.length === 0) return null;
    if (activeNames.length === 1) return t('chat.typingOne', { name: activeNames[0] });
    if (activeNames.length === 2) {
      return t('chat.typingTwo', { first: activeNames[0], second: activeNames[1] });
    }
    return t('chat.typingMany', {
      first: activeNames[0],
      count: activeNames.length - 1,
    });
  }, [typingEntries, scope.effectiveUserId, getUser, t]);

  // Draft, Attachments & Mutations
  const draft = useChatDraft(channelId, null);
  const attachments = useChatAttachments(channelId);

  const sendMutation = useSendMessageMutation();
  const updateMutation = useUpdateMessageMutation(channelId ?? '');
  const pinMutation = useTogglePinMutation(channelId ?? '');
  const reactionMutation = useToggleReactionMutation(channelId ?? '');
  const markReadMutation = useMarkChannelReadMutation();
  const restoreMutation = useRestoreChannelMutation();

  // Debounced markChannelRead when latest message is visible
  const markReadTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (markReadTimerRef.current !== null) {
        window.clearTimeout(markReadTimerRef.current);
      }
    };
  }, [channelId]);

  const handleReachedLatest = useCallback(
    (lastMessageId: string) => {
      if (!channelId || isImpersonating || !lastMessageId) return;
      if (channel?.lastReadMessageId === lastMessageId && (channel?.unreadCount ?? 0) === 0) {
        return;
      }
      if (markReadTimerRef.current !== null) {
        window.clearTimeout(markReadTimerRef.current);
      }
      markReadTimerRef.current = window.setTimeout(() => {
        markReadTimerRef.current = null;
        markReadMutation.mutate({ channelId, messageId: lastMessageId });
      }, 450);
    },
    [channelId, isImpersonating, channel?.lastReadMessageId, channel?.unreadCount, markReadMutation],
  );

  const handleSend = useCallback(() => {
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
      parentMessageId: null,
      attachments: readyAttachments,
      clientTempId,
    });
  }, [channelId, isImpersonating, channel?.isArchived, draft, attachments, sendMutation]);

  if (!channelId || !channel || !channelDisplay) {
    return (
      <div className="flex h-full flex-1 items-center justify-center bg-background">
        <ChatEmptyState
          icon={MessageSquare}
          title={t('chat.selectConversation')}
          description={t('chat.selectConversationHint')}
        />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-background">
      <ChatHeaderView
        channel={channel}
        displayTitle={channelDisplay.displayTitle}
        peerUsers={channelDisplay.peerUsers}
        isPeerOnline={channelDisplay.isOnline}
        activePanel={activePanel}
        onTogglePanel={onTogglePanel}
        onMobileBack={onMobileBack}
      />

      <ChatMessageListView
        channelId={channel.id}
        messages={messageVMs}
        language={language}
        isLoading={messagesQuery.isLoading}
        hasMoreOlder={Boolean(messagesQuery.hasNextPage)}
        isFetchingOlder={messagesQuery.isFetchingNextPage}
        editingMessageId={editingMessageId}
        canWrite={!isImpersonating && !channel.isArchived}
        renderAttachment={(att) => (
          <ChatAttachmentContainer
            attachment={att}
            onPreview={(target) => setPreviewAttachment(target)}
            onDownload={(target) => void attachments.downloadAttachment(target)}
          />
        )}
        onLoadOlder={() => void messagesQuery.fetchNextPage()}
        onReachedLatest={handleReachedLatest}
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
        onOpenThread={onOpenThread}
      />

      <ChatComposerView
        value={draft.value}
        onChange={(next) => {
          draft.setValue(next);
          if (next.trim().length > 0) {
            onNotifyTyping(channel.id);
          }
        }}
        onSend={handleSend}
        onFilesAdded={attachments.addFiles}
        onRemoveStagedAttachment={attachments.removeStaged}
        stagedAttachments={attachments.staged}
        placeholder={t('chat.composerPlaceholder', {
          target: channel.isDirectMessage
            ? channelDisplay.displayTitle
            : `#${channel.name}`,
        })}
        typingLabel={typingLabel}
        isImpersonating={isImpersonating}
        isArchived={channel.isArchived}
        canRestoreArchived={canModerate}
        onRestoreArchived={() => restoreMutation.mutate(channel.id)}
        isDraftSaving={draft.isSaving}
        isSending={sendMutation.isPending}
      />
    </div>
  );
}
