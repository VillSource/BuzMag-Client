import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  REALTIME_EVENTS,
  REALTIME_HUB_METHODS,
  type WireChatChannelMemberRead,
  type WireChatChannelRead,
  type WireChatTypingStarted,
} from '@/core/realtime/realtime-contracts';
import { realtimeHub } from '@/core/realtime/realtime-hub';
import { useRealtimeEvent } from '@/core/realtime/use-realtime-activity';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { normalizeMessage, normalizeReactions } from '@/modules/chat/adapters/chat-adapter';
import {
  chatQueryKeys,
  useChatInvalidate,
  useChatScope,
} from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import {
  patchChannelInListCache,
  updateMessageInInfiniteCache,
  upsertMessageInInfiniteCache,
} from '@/modules/chat/utils/chat-cache-helpers';

function asRecord(raw: unknown): Record<string, unknown> {
  return typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
}

function pickStr(rec: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'string' && val.length > 0) return val;
  }
  return null;
}

/**
 * Connects the Chat module to the global `/api/v1/realtime/hub` managed by
 * `ShellRuntime`. Never opens a second SignalR socket.
 */
export function useChatRealtimeBridge(activeChannelId: string | undefined) {
  const scope = useChatScope();
  const queryClient = useQueryClient();
  const invalidateChat = useChatInvalidate();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));
  const lastTypingEmitRef = useRef<{ channelId: string; at: number } | null>(null);

  // Track channel group membership on the shared hub
  useEffect(() => {
    if (!activeChannelId) return;
    realtimeHub.joinChannel(activeChannelId);
    return () => {
      realtimeHub.leaveChannel(activeChannelId);
    };
  }, [activeChannelId]);

  // Prune expired typing indicators every second
  useEffect(() => {
    const timer = window.setInterval(() => {
      useChatStore.getState().pruneExpiredTyping();
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // 1. ChatTypingStarted
  useRealtimeEvent(REALTIME_EVENTS.chatTypingStarted, (payload) => {
    const data = payload as Partial<WireChatTypingStarted> | null;
    if (!data?.channelId || !data?.userId) return;
    if (data.userId === scope.effectiveUserId) return;
    useChatStore.getState().addTypingUser(data.channelId, data.userId, 4500);
  });

  // 2. ChatTypingStopped
  useRealtimeEvent(REALTIME_EVENTS.chatTypingStopped, (payload) => {
    const data = payload as Partial<WireChatTypingStarted> | null;
    if (!data?.channelId || !data?.userId) return;
    useChatStore.getState().removeTypingUser(data.channelId, data.userId);
  });

  // 3. ChatMessageCreated
  useRealtimeEvent(REALTIME_EVENTS.chatMessageCreated, (payload) => {
    const msg = normalizeMessage(payload, scope.effectiveUserId);
    if (!msg.id || !msg.channelId) return;

    if (msg.authorUserId) {
      useChatStore.getState().removeTypingUser(msg.channelId, msg.authorUserId);
    }

    if (msg.parentMessageId) {
      upsertMessageInInfiniteCache(
        queryClient,
        chatQueryKeys.messageReplies(scope, msg.parentMessageId),
        msg,
      );
      updateMessageInInfiniteCache(
        queryClient,
        chatQueryKeys.channelMessages(scope, msg.channelId),
        msg.parentMessageId,
        (parent) => ({
          ...parent,
          replyCount: parent.replyCount + 1,
          lastReplyAt: msg.createdAtUtc,
        }),
      );
      return;
    }

    upsertMessageInInfiniteCache(
      queryClient,
      chatQueryKeys.channelMessages(scope, msg.channelId),
      msg,
    );

    const isOwn = msg.authorUserId === scope.effectiveUserId;
    const isViewingChannel = msg.channelId === activeChannelId;

    patchChannelInListCache(queryClient, scope, msg.channelId, (ch) => ({
      ...ch,
      lastMessageAt: msg.createdAtUtc,
      lastMessagePreview: msg.body || msg.attachments[0]?.fileName || 'Attachment',
      unreadCount: !isOwn && !isViewingChannel ? ch.unreadCount + 1 : ch.unreadCount,
    }));
  });

  // 4. ChatChannelMemberRead
  useRealtimeEvent(REALTIME_EVENTS.chatChannelMemberRead, (payload) => {
    const data = payload as Partial<WireChatChannelMemberRead> | null;
    if (!data?.channelId || !data?.userId || !data?.lastReadMessageId) return;
    useChatStore
      .getState()
      .setMemberReadReceipt(data.channelId, data.userId, data.lastReadMessageId);
  });

  // 5. ChatChannelRead (caller's read marker synced across devices/tabs)
  useRealtimeEvent(REALTIME_EVENTS.chatChannelRead, (payload) => {
    const data = payload as Partial<WireChatChannelRead> | null;
    if (!data?.channelId || !data?.lastReadMessageId) return;
    const lastReadId = data.lastReadMessageId;
    patchChannelInListCache(queryClient, scope, data.channelId, (ch) => ({
      ...ch,
      unreadCount: 0,
      lastReadMessageId: lastReadId,
    }));
  });

  // 6. Message Updated / Deleted / Pinned / Unpinned / Reactions
  useRealtimeEvent(REALTIME_EVENTS.chatMessageUpdated, (payload) => {
    const msg = normalizeMessage(payload, scope.effectiveUserId);
    if (!msg.id || !msg.channelId) return;
    const key = msg.parentMessageId
      ? chatQueryKeys.messageReplies(scope, msg.parentMessageId)
      : chatQueryKeys.channelMessages(scope, msg.channelId);
    updateMessageInInfiniteCache(queryClient, key, msg.id, (prev) => ({
      ...prev,
      body: msg.body,
      isEdited: true,
      editedAtUtc: msg.editedAtUtc ?? new Date().toISOString(),
    }));
  });

  useRealtimeEvent(REALTIME_EVENTS.chatMessageDeleted, (payload) => {
    const rec = asRecord(payload);
    const id = pickStr(rec, 'id', 'Id', 'messageId', 'MessageId');
    const channelId = pickStr(rec, 'channelId', 'ChannelId') ?? activeChannelId;
    if (!id || !channelId) return;
    updateMessageInInfiniteCache(
      queryClient,
      chatQueryKeys.channelMessages(scope, channelId),
      id,
      (prev) => ({
        ...prev,
        isDeleted: true,
        deletedAtUtc: new Date().toISOString(),
        body: '',
        attachments: [],
      }),
    );
  });

  useRealtimeEvent(
    [REALTIME_EVENTS.chatMessagePinned, REALTIME_EVENTS.chatMessageUnpinned],
    (payload, target) => {
      const rec = asRecord(payload);
      const id = pickStr(rec, 'id', 'Id', 'messageId', 'MessageId');
      const channelId = pickStr(rec, 'channelId', 'ChannelId') ?? activeChannelId;
      if (!id || !channelId) return;
      const pinned = target === REALTIME_EVENTS.chatMessagePinned;
      updateMessageInInfiniteCache(
        queryClient,
        chatQueryKeys.channelMessages(scope, channelId),
        id,
        (prev) => ({
          ...prev,
          isPinned: pinned,
          pinnedAtUtc: pinned ? pickStr(rec, 'pinnedAtUtc') ?? new Date().toISOString() : null,
          pinnedByUserId: pinned ? pickStr(rec, 'pinnedByUserId') : null,
        }),
      );
      void queryClient.invalidateQueries({
        queryKey: chatQueryKeys.pinnedMessages(scope, channelId),
      });
    },
  );

  useRealtimeEvent(
    [...REALTIME_EVENTS.chatReactionAdded, ...REALTIME_EVENTS.chatReactionRemoved],
    (payload) => {
      const rec = asRecord(payload);
      const messageId = pickStr(rec, 'messageId', 'MessageId', 'id', 'Id');
      const channelId = pickStr(rec, 'channelId', 'ChannelId') ?? activeChannelId;
      if (!messageId || !channelId) return;
      if (Array.isArray(rec.reactions)) {
        const nextReactions = normalizeReactions(rec.reactions, scope.effectiveUserId);
        updateMessageInInfiniteCache(
          queryClient,
          chatQueryKeys.channelMessages(scope, channelId),
          messageId,
          (prev) => ({ ...prev, reactions: nextReactions }),
        );
      } else {
        void queryClient.invalidateQueries({
          queryKey: chatQueryKeys.channelMessages(scope, channelId),
        });
      }
    },
  );

  // 7. Channel / Membership structural events
  useRealtimeEvent(
    [
      REALTIME_EVENTS.chatChannelCreated,
      REALTIME_EVENTS.chatChannelUpdated,
      REALTIME_EVENTS.chatChannelArchived,
      REALTIME_EVENTS.chatChannelRestored,
      ...REALTIME_EVENTS.chatChannelMemberAdded,
      ...REALTIME_EVENTS.chatChannelMemberRemoved,
    ],
    () => {
      void invalidateChat('/api/v1/chat/channels');
    },
  );

  const notifyTyping = useCallback(
    (channelId: string) => {
      if (isImpersonating || !channelId) return;
      const now = Date.now();
      const prev = lastTypingEmitRef.current;
      if (prev && prev.channelId === channelId && now - prev.at < 2500) {
        return;
      }
      lastTypingEmitRef.current = { channelId, at: now };
      void realtimeHub.invoke(REALTIME_HUB_METHODS.startTyping, channelId);
    },
    [isImpersonating],
  );

  return { notifyTyping };
}
