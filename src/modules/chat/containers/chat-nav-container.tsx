import { useMemo, useState } from 'react';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { usePresenceLookup } from '@/core/realtime/use-realtime-activity';
import { useRealtimeStore } from '@/core/realtime/use-realtime-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { ChatNavView } from '@/modules/chat/components/chat-nav-view';
import { useChatScope } from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import type { ChatChannel, ChatChannelListItemVM } from '@/modules/chat/types/chat.types';
import { resolveChannelDisplay } from '@/modules/chat/utils/chat-view-models';

interface ChatNavContainerProps {
  channels: ChatChannel[];
  activeChannelId: string | undefined;
  onSelectChannel: (channelId: string) => void;
  onOpenCreateChannel: () => void;
  onOpenDiscoverChannels: () => void;
  onOpenNewDm: () => void;
  onOpenGlobalSearch: () => void;
  className?: string;
}

export function ChatNavContainer({
  channels,
  activeChannelId,
  onSelectChannel,
  onOpenCreateChannel,
  onOpenDiscoverChannels,
  onOpenNewDm,
  onOpenGlobalSearch,
  className,
}: ChatNavContainerProps) {
  const scope = useChatScope();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));
  const connectionState = useRealtimeStore((state) => state.connectionState);
  const channelsSectionOpen = useChatStore((state) => state.channelsSectionOpen);
  const dmsSectionOpen = useChatStore((state) => state.dmsSectionOpen);
  const showArchivedChannels = useChatStore((state) => state.showArchivedChannels);
  const toggleChannelsSection = useChatStore((state) => state.toggleChannelsSection);
  const toggleDmsSection = useChatStore((state) => state.toggleDmsSection);
  const setShowArchivedChannels = useChatStore((state) => state.setShowArchivedChannels);

  const [filterText, setFilterText] = useState('');

  const dmPeerIds = useMemo(() => {
    const ids: string[] = [];
    for (const ch of channels) {
      if (!ch.isDirectMessage) continue;
      for (const uid of ch.memberUserIds) {
        if (uid !== scope.effectiveUserId) ids.push(uid);
      }
    }
    return ids;
  }, [channels, scope.effectiveUserId]);

  const { getUser } = useResolveUsers(dmPeerIds);
  const presenceByUserId = usePresenceLookup(dmPeerIds);

  const { channelItems, dmItems, archivedCount } = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const chList: ChatChannelListItemVM[] = [];
    const dmList: ChatChannelListItemVM[] = [];
    let archived = 0;

    for (const ch of channels) {
      if (!ch.isDirectMessage && ch.isArchived) {
        archived += 1;
        if (!showArchivedChannels) continue;
      }

      const resolved = resolveChannelDisplay(
        ch,
        scope.effectiveUserId,
        getUser,
        presenceByUserId,
      );

      if (q && !resolved.displayTitle.toLowerCase().includes(q)) {
        continue;
      }

      const vm: ChatChannelListItemVM = {
        channel: ch,
        displayTitle: resolved.displayTitle,
        subtitle: ch.lastMessagePreview,
        peerUsers: resolved.peerUsers,
        isOnline: resolved.isOnline,
      };

      if (ch.isDirectMessage) {
        dmList.push(vm);
      } else {
        chList.push(vm);
      }
    }

    return { channelItems: chList, dmItems: dmList, archivedCount: archived };
  }, [
    channels,
    filterText,
    showArchivedChannels,
    scope.effectiveUserId,
    getUser,
    presenceByUserId,
  ]);

  return (
    <ChatNavView
      channels={channelItems}
      directMessages={dmItems}
      archivedCount={archivedCount}
      activeChannelId={activeChannelId}
      filterText={filterText}
      onFilterTextChange={setFilterText}
      channelsSectionOpen={channelsSectionOpen}
      dmsSectionOpen={dmsSectionOpen}
      showArchivedChannels={showArchivedChannels}
      onToggleChannelsSection={toggleChannelsSection}
      onToggleDmsSection={toggleDmsSection}
      onToggleShowArchived={() => setShowArchivedChannels(!showArchivedChannels)}
      onSelectChannel={onSelectChannel}
      onOpenCreateChannel={onOpenCreateChannel}
      onOpenDiscoverChannels={onOpenDiscoverChannels}
      onOpenNewDm={onOpenNewDm}
      onOpenGlobalSearch={onOpenGlobalSearch}
      connectionState={connectionState}
      canWrite={!isImpersonating}
      className={className}
    />
  );
}
