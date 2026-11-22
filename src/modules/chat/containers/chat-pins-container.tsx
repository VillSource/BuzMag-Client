import { useMemo } from 'react';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { ChatPinsPanelView } from '@/modules/chat/components/chat-pins-panel-view';
import { useTogglePinMutation } from '@/modules/chat/hooks/use-chat-mutations';
import { usePinnedMessagesQuery } from '@/modules/chat/hooks/use-chat-queries';
import type { ChatPinVM } from '@/modules/chat/types/chat.types';

interface ChatPinsContainerProps {
  channelId: string;
  isArchived: boolean;
  onClose: () => void;
}

export function ChatPinsContainer({
  channelId,
  isArchived,
  onClose,
}: ChatPinsContainerProps) {
  const language = useShellConfigStore((state) => state.language);
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));

  const pinsQuery = usePinnedMessagesQuery(channelId, true);
  const messages = pinsQuery.data ?? [];

  const userIds = useMemo(() => {
    const ids: string[] = [];
    for (const msg of messages) {
      if (msg.authorUserId) ids.push(msg.authorUserId);
      if (msg.pinnedByUserId) ids.push(msg.pinnedByUserId);
    }
    return ids;
  }, [messages]);

  const { getUser } = useResolveUsers(userIds);
  const pinMutation = useTogglePinMutation(channelId);

  const pinVMs: ChatPinVM[] = useMemo(
    () =>
      messages.map((message) => ({
        message,
        author: getUser(message.authorUserId),
        pinnedBy: message.pinnedByUserId ? getUser(message.pinnedByUserId) : null,
        canUnpin: !isImpersonating && !isArchived,
      })),
    [messages, getUser, isImpersonating, isArchived],
  );

  return (
    <ChatPinsPanelView
      pins={pinVMs}
      language={language}
      isLoading={pinsQuery.isLoading}
      onUnpin={(messageId) => pinMutation.mutate({ messageId, shouldPin: false })}
      onClose={onClose}
    />
  );
}
