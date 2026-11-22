import { useEffect, useMemo, useState } from 'react';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { ChatSearchPanelView } from '@/modules/chat/components/chat-search-panel-view';
import { useSearchMessagesQuery } from '@/modules/chat/hooks/use-chat-queries';
import type { ChatSearchHitVM } from '@/modules/chat/types/chat.types';

interface ChatSearchContainerProps {
  activeChannelId: string | undefined;
  initialQuery?: string;
  onSyncQueryParam: (q: string | undefined) => void;
  onSelectChannel: (channelId: string) => void;
  onClose: () => void;
}

export function ChatSearchContainer({
  activeChannelId,
  initialQuery = '',
  onSyncQueryParam,
  onSelectChannel,
  onClose,
}: ChatSearchContainerProps) {
  const language = useShellConfigStore((state) => state.language);
  const [queryText, setQueryText] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [scopeMode, setScopeMode] = useState<'channel' | 'all'>(
    activeChannelId ? 'channel' : 'all',
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryText.trim());
      onSyncQueryParam(queryText.trim() || undefined);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [queryText, onSyncQueryParam]);

  const targetChannelId = scopeMode === 'channel' ? activeChannelId : undefined;
  const searchQuery = useSearchMessagesQuery(
    debouncedQuery,
    targetChannelId,
    debouncedQuery.length > 0,
  );

  const hits = searchQuery.data?.items ?? [];
  const authorIds = useMemo(
    () => hits.map((h) => h.message.authorUserId).filter(Boolean),
    [hits],
  );
  const { getUser } = useResolveUsers(authorIds);

  const hitVMs: ChatSearchHitVM[] = useMemo(
    () =>
      hits.map((hit) => ({
        hit,
        author: getUser(hit.message.authorUserId),
      })),
    [hits, getUser],
  );

  return (
    <ChatSearchPanelView
      queryText={queryText}
      onQueryTextChange={setQueryText}
      scopeMode={scopeMode}
      onScopeModeChange={setScopeMode}
      hasActiveChannel={Boolean(activeChannelId)}
      hits={hitVMs}
      language={language}
      isLoading={searchQuery.isFetching}
      onSelectHit={(channelId) => {
        onSelectChannel(channelId);
      }}
      onClose={onClose}
    />
  );
}
