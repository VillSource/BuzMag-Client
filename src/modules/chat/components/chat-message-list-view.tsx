import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, Loader2, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/core/api/contracts';
import { Button } from '@/core/components/ui/button';
import { Skeleton } from '@/core/components/ui/skeleton';
import { ChatEmptyState } from '@/modules/chat/components/chat-empty-state';
import { ChatMessageItemView } from '@/modules/chat/components/chat-message-item-view';
import type { ChatAttachment, ChatMessageVM } from '@/modules/chat/types/chat.types';

interface ChatMessageListViewProps {
  channelId: string;
  messages: ChatMessageVM[];
  language: AppLanguage;
  isLoading: boolean;
  hasMoreOlder: boolean;
  isFetchingOlder: boolean;
  editingMessageId: string | null;
  canWrite: boolean;
  renderAttachment: (attachment: ChatAttachment) => ReactNode;
  onLoadOlder: () => void;
  onReachedLatest: (lastMessageId: string) => void;
  onStartEdit: (messageId: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, nextBody: string) => void;
  onRequestDelete: (messageId: string) => void;
  onTogglePin: (messageId: string, shouldPin: boolean) => void;
  onToggleReaction: (messageId: string, emoji: string, currentlyReacted: boolean) => void;
  onOpenThread: (messageId: string) => void;
}

export function ChatMessageListView({
  channelId,
  messages,
  language,
  isLoading,
  hasMoreOlder,
  isFetchingOlder,
  editingMessageId,
  canWrite,
  renderAttachment,
  onLoadOlder,
  onReachedLatest,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRequestDelete,
  onTogglePin,
  onToggleReaction,
  onOpenThread,
}: ChatMessageListViewProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const wasNearBottomRef = useRef(true);
  const prevScrollHeightRef = useRef(0);
  const prevChannelRef = useRef<string | null>(null);
  const lastMarkedReadRef = useRef<string | null>(null);

  const [showJumpButton, setShowJumpButton] = useState(false);

  const latestMessageId = messages[messages.length - 1]?.message.id;

  const scrollToBottom = (behavior: ScrollBehavior = 'auto') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    wasNearBottomRef.current = true;
    setShowJumpButton(false);
    if (latestMessageId && lastMarkedReadRef.current !== latestMessageId) {
      lastMarkedReadRef.current = latestMessageId;
      onReachedLatest(latestMessageId);
    }
  };

  // Reset scroll anchor on channel switch
  useEffect(() => {
    if (prevChannelRef.current !== channelId) {
      prevChannelRef.current = channelId;
      wasNearBottomRef.current = true;
      lastMarkedReadRef.current = null;
      setShowJumpButton(false);
    }
  }, [channelId]);

  // Preserve scroll position when prepending older messages, or auto-stick to bottom
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    if (isFetchingOlder) {
      prevScrollHeightRef.current = el.scrollHeight;
      return;
    }

    if (prevScrollHeightRef.current > 0 && el.scrollHeight > prevScrollHeightRef.current && !wasNearBottomRef.current) {
      el.scrollTop += el.scrollHeight - prevScrollHeightRef.current;
      prevScrollHeightRef.current = 0;
      return;
    }

    prevScrollHeightRef.current = el.scrollHeight;
    if (wasNearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      if (latestMessageId && lastMarkedReadRef.current !== latestMessageId) {
        lastMarkedReadRef.current = latestMessageId;
        onReachedLatest(latestMessageId);
      }
    } else if (messages.length > 0) {
      setShowJumpButton(true);
    }
  }, [messages.length, latestMessageId, isFetchingOlder, channelId, onReachedLatest]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom <= 120;
    wasNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setShowJumpButton(false);
      if (latestMessageId && lastMarkedReadRef.current !== latestMessageId) {
        lastMarkedReadRef.current = latestMessageId;
        onReachedLatest(latestMessageId);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 space-y-4 overflow-hidden p-4">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-start gap-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto overscroll-contain py-3"
      >
        {hasMoreOlder ? (
          <div className="mb-3 flex justify-center">
            <Button
              variant="outline"
              size="sm"
              disabled={isFetchingOlder}
              onClick={() => {
                if (scrollRef.current) {
                  prevScrollHeightRef.current = scrollRef.current.scrollHeight;
                  wasNearBottomRef.current = false;
                }
                onLoadOlder();
              }}
            >
              {isFetchingOlder ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{t('chat.loadingOlder')}</span>
                </>
              ) : (
                <span>{t('chat.loadOlder')}</span>
              )}
            </Button>
          </div>
        ) : null}

        {messages.length === 0 ? (
          <ChatEmptyState
            icon={MessageSquare}
            title={t('chat.noMessages')}
            description={t('chat.noMessagesHint')}
            className="h-full min-h-64"
          />
        ) : (
          <div className="space-y-0.5">
            {messages.map((vm) => (
              <ChatMessageItemView
                key={vm.message.clientTempId ?? vm.message.id}
                vm={vm}
                language={language}
                isEditing={editingMessageId === vm.message.id}
                canWrite={canWrite}
                renderAttachment={renderAttachment}
                onStartEdit={onStartEdit}
                onCancelEdit={onCancelEdit}
                onSaveEdit={onSaveEdit}
                onRequestDelete={onRequestDelete}
                onTogglePin={onTogglePin}
                onToggleReaction={onToggleReaction}
                onOpenThread={onOpenThread}
              />
            ))}
          </div>
        )}
      </div>

      {showJumpButton ? (
        <Button
          size="sm"
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-3 right-4 z-10 rounded-full shadow-float"
        >
          <ArrowDown className="size-3.5" />
          <span>{t('chat.jumpToLatest')}</span>
        </Button>
      ) : null}
    </div>
  );
}
