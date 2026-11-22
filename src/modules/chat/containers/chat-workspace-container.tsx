import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sheet, SheetContent } from '@/core/components/ui/sheet';
import type { WorkspaceSearch } from '@/core/utils/nav-model';
import { ChatConversationContainer } from '@/modules/chat/containers/chat-conversation-container';
import { ChatDialogsContainer } from '@/modules/chat/containers/chat-dialogs-container';
import { ChatInfoContainer } from '@/modules/chat/containers/chat-info-container';
import { ChatNavContainer } from '@/modules/chat/containers/chat-nav-container';
import { ChatPinsContainer } from '@/modules/chat/containers/chat-pins-container';
import { ChatSearchContainer } from '@/modules/chat/containers/chat-search-container';
import { ChatThreadContainer } from '@/modules/chat/containers/chat-thread-container';
import { useMyChannelsQuery } from '@/modules/chat/hooks/use-chat-queries';
import { useChatRealtimeBridge } from '@/modules/chat/hooks/use-chat-realtime-bridge';
import { useChatSearchNav } from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import type {
  ChatConfirmAction,
  ChatRightPanelMode,
} from '@/modules/chat/types/chat.types';

function isRightPanelMode(val: string | undefined): val is ChatRightPanelMode {
  return val === 'info' || val === 'pins' || val === 'search';
}

export function ChatWorkspaceContainer({ search }: { search: WorkspaceSearch }) {
  const updateSearch = useChatSearchNav();
  const channelsQuery = useMyChannelsQuery();
  const channels = channelsQuery.data?.items ?? [];

  const mobileView = useChatStore((state) => state.mobileView);
  const setMobileView = useChatStore((state) => state.setMobileView);

  const [createOpen, setCreateOpen] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [newDmOpen, setNewDmOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ChatConfirmAction | null>(null);

  const activeChannelId = search.channelId;
  const activeThreadId = search.threadId;
  const activePanel = isRightPanelMode(search.panel) ? search.panel : undefined;

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId),
    [channels, activeChannelId],
  );

  const joinedChannelIds = useMemo(
    () => new Set(channels.map((c) => c.id)),
    [channels],
  );

  // Auto-select first non-archived channel when landing on /chat/workspace with no ?channelId
  useEffect(() => {
    if (activeChannelId || channels.length === 0) return;
    const first = channels.find((c) => !c.isArchived) ?? channels[0];
    if (first) {
      updateSearch({ channelId: first.id }, true);
    }
  }, [activeChannelId, channels, updateSearch]);

  // Attach chat real-time listeners to the single global SignalR hub
  const { notifyTyping } = useChatRealtimeBridge(activeChannelId);

  const handleSelectChannel = useCallback(
    (channelId: string) => {
      setMobileView('chat');
      updateSearch(
        {
          channelId,
          threadId: undefined,
          panel: activePanel === 'search' ? undefined : activePanel,
          q: undefined,
        },
        false,
      );
    },
    [setMobileView, updateSearch, activePanel],
  );

  const handleTogglePanel = useCallback(
    (panel: ChatRightPanelMode) => {
      if (activePanel === panel && !activeThreadId) {
        updateSearch({ panel: undefined, q: undefined }, true);
      } else {
        updateSearch({ panel, threadId: undefined }, false);
      }
    },
    [activePanel, activeThreadId, updateSearch],
  );

  const handleOpenThread = useCallback(
    (messageId: string) => {
      updateSearch({ threadId: messageId, panel: undefined }, false);
    },
    [updateSearch],
  );

  const handleCloseRightPane = useCallback(() => {
    updateSearch({ threadId: undefined, panel: undefined, q: undefined }, true);
  }, [updateSearch]);

  const handleSyncQueryParam = useCallback(
    (q: string | undefined) => {
      updateSearch({ q }, true);
    },
    [updateSearch],
  );

  const hasRightPane = Boolean(activeThreadId || activePanel);

  const renderRightPaneContent = () => {
    if (activeThreadId) {
      return (
        <ChatThreadContainer
          channel={activeChannel}
          threadId={activeThreadId}
          onClose={handleCloseRightPane}
          onRequestConfirm={setConfirmAction}
        />
      );
    }
    if (activePanel === 'info' && activeChannel) {
      return (
        <ChatInfoContainer
          channel={activeChannel}
          onOpenInvite={() => setInviteOpen(true)}
          onRequestConfirm={setConfirmAction}
          onClose={handleCloseRightPane}
        />
      );
    }
    if (activePanel === 'pins' && activeChannelId) {
      return (
        <ChatPinsContainer
          channelId={activeChannelId}
          isArchived={Boolean(activeChannel?.isArchived)}
          onClose={handleCloseRightPane}
        />
      );
    }
    if (activePanel === 'search') {
      return (
        <ChatSearchContainer
          activeChannelId={activeChannelId}
          initialQuery={search.q}
          onSyncQueryParam={handleSyncQueryParam}
          onSelectChannel={handleSelectChannel}
          onClose={handleCloseRightPane}
        />
      );
    }
    return null;
  };

  const rightPaneContent = renderRightPaneContent();

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden pb-22 lg:pb-0">
      {/* Desktop Twin (hidden lg:flex) */}
      <div className="hidden h-full min-w-0 flex-1 overflow-hidden lg:flex">
        <ChatNavContainer
          channels={channels}
          activeChannelId={activeChannelId}
          onSelectChannel={handleSelectChannel}
          onOpenCreateChannel={() => setCreateOpen(true)}
          onOpenDiscoverChannels={() => setDiscoverOpen(true)}
          onOpenNewDm={() => setNewDmOpen(true)}
          onOpenGlobalSearch={() => updateSearch({ panel: 'search', threadId: undefined }, false)}
          className="w-64 shrink-0 xl:w-72"
        />

        <ChatConversationContainer
          channelId={activeChannelId}
          fallbackChannel={activeChannel}
          activePanel={activePanel}
          onTogglePanel={handleTogglePanel}
          onOpenThread={handleOpenThread}
          onMobileBack={() => setMobileView('nav')}
          onNotifyTyping={notifyTyping}
          onRequestConfirm={setConfirmAction}
        />

        {hasRightPane && rightPaneContent ? (
          <aside className="h-full w-80 shrink-0 border-l border-border xl:w-96">
            {rightPaneContent}
          </aside>
        ) : null}
      </div>

      {/* Mobile Twin (lg:hidden) */}
      <div className="flex h-full min-w-0 flex-1 overflow-hidden lg:hidden">
        {!activeChannelId || mobileView === 'nav' ? (
          <ChatNavContainer
            channels={channels}
            activeChannelId={activeChannelId}
            onSelectChannel={handleSelectChannel}
            onOpenCreateChannel={() => setCreateOpen(true)}
            onOpenDiscoverChannels={() => setDiscoverOpen(true)}
            onOpenNewDm={() => setNewDmOpen(true)}
            onOpenGlobalSearch={() => updateSearch({ panel: 'search', threadId: undefined }, false)}
            className="w-full border-r-0"
          />
        ) : (
          <ChatConversationContainer
            channelId={activeChannelId}
            fallbackChannel={activeChannel}
            activePanel={activePanel}
            onTogglePanel={handleTogglePanel}
            onOpenThread={handleOpenThread}
            onMobileBack={() => setMobileView('nav')}
            onNotifyTyping={notifyTyping}
            onRequestConfirm={setConfirmAction}
          />
        )}

        <Sheet
          open={hasRightPane && Boolean(rightPaneContent)}
          onOpenChange={(open) => {
            if (!open) handleCloseRightPane();
          }}
        >
          <SheetContent side="right" showCloseButton={false} className="w-full max-w-md p-0">
            {rightPaneContent}
          </SheetContent>
        </Sheet>
      </div>

      {/* Shared Dialogs */}
      <ChatDialogsContainer
        activeChannel={activeChannel}
        activeThreadId={activeThreadId}
        joinedChannelIds={joinedChannelIds}
        createOpen={createOpen}
        onCreateOpenChange={setCreateOpen}
        discoverOpen={discoverOpen}
        onDiscoverOpenChange={setDiscoverOpen}
        newDmOpen={newDmOpen}
        onNewDmOpenChange={setNewDmOpen}
        inviteOpen={inviteOpen}
        onInviteOpenChange={setInviteOpen}
        confirmAction={confirmAction}
        onConfirmActionChange={setConfirmAction}
        onNavigateToChannel={handleSelectChannel}
      />
    </div>
  );
}
