import { useMemo } from 'react';
import { useResolveUsers } from '@/core/identity/use-identity-directory';
import { usePresenceLookup } from '@/core/realtime/use-realtime-activity';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { ChatInfoPanelView } from '@/modules/chat/components/chat-info-panel-view';
import {
  useRestoreChannelMutation,
  useUpdateChannelMutation,
} from '@/modules/chat/hooks/use-chat-mutations';
import { useChannelDetailQuery } from '@/modules/chat/hooks/use-chat-queries';
import { useChatScope } from '@/modules/chat/hooks/use-chat-scope';
import type {
  ChatChannel,
  ChatConfirmAction,
  ChatMemberVM,
} from '@/modules/chat/types/chat.types';
import { resolveChannelDisplay } from '@/modules/chat/utils/chat-view-models';

interface ChatInfoContainerProps {
  channel: ChatChannel;
  onOpenInvite: () => void;
  onRequestConfirm: (action: ChatConfirmAction) => void;
  onClose: () => void;
}

export function ChatInfoContainer({
  channel: fallbackChannel,
  onOpenInvite,
  onRequestConfirm,
  onClose,
}: ChatInfoContainerProps) {
  const scope = useChatScope();
  const ability = useAppAbility();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));

  const detailQuery = useChannelDetailQuery(fallbackChannel.id);
  const channel = detailQuery.data ?? fallbackChannel;

  const memberIds = useMemo(() => {
    const ids = new Set<string>(channel.memberUserIds);
    for (const m of channel.members) ids.add(m.userId);
    return Array.from(ids);
  }, [channel.memberUserIds, channel.members]);

  const { getUser } = useResolveUsers(memberIds);
  const presenceByUserId = usePresenceLookup(memberIds);

  const isGlobalAdmin = ability.can('manage', 'Chat');
  const isChannelAdmin =
    channel.currentUserRole === 'owner' || channel.currentUserRole === 'admin';
  const isChannelModerator = isChannelAdmin || channel.currentUserRole === 'moderator';

  const canEditChannel = !isImpersonating && (isGlobalAdmin || isChannelAdmin);
  const canArchiveOrRestore = !isImpersonating && (isGlobalAdmin || isChannelModerator);
  const canInviteMembers = !isImpersonating && (isGlobalAdmin || isChannelModerator || !channel.isPrivate);
  const canLeaveChannel = !isImpersonating && !channel.isDirectMessage;

  const display = useMemo(
    () => resolveChannelDisplay(channel, scope.effectiveUserId, getUser, presenceByUserId),
    [channel, scope.effectiveUserId, getUser, presenceByUserId],
  );

  const memberVMs: ChatMemberVM[] = useMemo(() => {
    const roleMap = new Map(channel.members.map((m) => [m.userId, m.role]));
    return memberIds.map((uid) => {
      const role = roleMap.get(uid) ?? 'member';
      const isSelf = uid === scope.effectiveUserId;
      return {
        user: getUser(uid),
        role,
        isOnline: Boolean(presenceByUserId[uid]?.isOnline),
        isSelf,
        canRemove:
          !isImpersonating &&
          !channel.isDirectMessage &&
          !isSelf &&
          (isGlobalAdmin || isChannelAdmin) &&
          role !== 'owner',
      };
    });
  }, [
    memberIds,
    channel.members,
    channel.isDirectMessage,
    scope.effectiveUserId,
    getUser,
    presenceByUserId,
    isImpersonating,
    isGlobalAdmin,
    isChannelAdmin,
  ]);

  const updateMutation = useUpdateChannelMutation(channel.id);
  const restoreMutation = useRestoreChannelMutation();

  return (
    <ChatInfoPanelView
      channel={channel}
      displayTitle={display.displayTitle}
      members={memberVMs}
      canEditChannel={canEditChannel}
      canArchiveOrRestore={canArchiveOrRestore}
      canInviteMembers={canInviteMembers}
      canLeaveChannel={canLeaveChannel}
      isUpdating={updateMutation.isPending || restoreMutation.isPending}
      onSaveChannel={(payload) => updateMutation.mutate(payload)}
      onArchiveChannel={() =>
        onRequestConfirm({
          kind: 'archive-channel',
          channelId: channel.id,
          channelName: channel.name,
        })
      }
      onRestoreChannel={() => restoreMutation.mutate(channel.id)}
      onOpenInvite={onOpenInvite}
      onRemoveMember={(userId, userName) =>
        onRequestConfirm({
          kind: 'remove-member',
          channelId: channel.id,
          userId,
          userName,
        })
      }
      onLeaveChannel={() =>
        onRequestConfirm({
          kind: 'leave-channel',
          channelId: channel.id,
          channelName: channel.name,
        })
      }
      onClose={onClose}
    />
  );
}
