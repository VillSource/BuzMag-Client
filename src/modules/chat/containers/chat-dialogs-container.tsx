import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { createChannelCommandSchema } from '@/core/api/generated/zod/createChannelCommandSchema';
import type { ResolvedUser } from '@/core/identity/identity.types';
import { useIdentityUserSearch } from '@/core/identity/use-identity-directory';
import { usePresenceLookup } from '@/core/realtime/use-realtime-activity';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { ChatAttachmentPreviewContainer } from '@/modules/chat/containers/chat-attachment-container';
import { ConfirmChatDialog } from '@/modules/chat/components/dialogs/confirm-chat-dialog';
import { CreateChannelDialog } from '@/modules/chat/components/dialogs/create-channel-dialog';
import { DiscoverChannelsDialog } from '@/modules/chat/components/dialogs/discover-channels-dialog';
import {
  UserPickerDialog,
  type UserPickerOption,
} from '@/modules/chat/components/dialogs/user-picker-dialog';
import { useChatAttachments } from '@/modules/chat/hooks/use-chat-attachments';
import {
  useAddChannelMembersMutation,
  useArchiveChannelMutation,
  useCreateChannelMutation,
  useDeleteMessageMutation,
  useFindOrCreateDmMutation,
  useRemoveChannelMemberMutation,
} from '@/modules/chat/hooks/use-chat-mutations';
import { useDiscoverChannelsQuery } from '@/modules/chat/hooks/use-chat-queries';
import { useChatScope } from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import type { ChatChannel, ChatConfirmAction } from '@/modules/chat/types/chat.types';

interface ChatDialogsContainerProps {
  activeChannel: ChatChannel | undefined;
  activeThreadId: string | undefined;
  joinedChannelIds: ReadonlySet<string>;
  createOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
  discoverOpen: boolean;
  onDiscoverOpenChange: (open: boolean) => void;
  newDmOpen: boolean;
  onNewDmOpenChange: (open: boolean) => void;
  inviteOpen: boolean;
  onInviteOpenChange: (open: boolean) => void;
  confirmAction: ChatConfirmAction | null;
  onConfirmActionChange: (action: ChatConfirmAction | null) => void;
  onNavigateToChannel: (channelId: string) => void;
}

export function ChatDialogsContainer({
  activeChannel,
  activeThreadId,
  joinedChannelIds,
  createOpen,
  onCreateOpenChange,
  discoverOpen,
  onDiscoverOpenChange,
  newDmOpen,
  onNewDmOpenChange,
  inviteOpen,
  onInviteOpenChange,
  confirmAction,
  onConfirmActionChange,
  onNavigateToChannel,
}: ChatDialogsContainerProps) {
  const { t } = useTranslation();
  const scope = useChatScope();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.user?.impersonation));
  const previewAttachment = useChatStore((state) => state.previewAttachment);
  const setPreviewAttachment = useChatStore((state) => state.setPreviewAttachment);
  const { downloadAttachment } = useChatAttachments(activeChannel?.id);

  // Discover state
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [debouncedDiscover, setDebouncedDiscover] = useState('');
  const [joiningChannelId, setJoiningChannelId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedDiscover(discoverSearch.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [discoverSearch]);

  const discoverQuery = useDiscoverChannelsQuery(debouncedDiscover, discoverOpen);

  // User picker state (shared by New DM + Invite Members)
  const pickerMode: 'dm' | 'invite' | null = newDmOpen ? 'dm' : inviteOpen ? 'invite' : null;
  const [peopleSearch, setPeopleSearch] = useState('');
  const [debouncedPeopleSearch, setDebouncedPeopleSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<ResolvedUser[]>([]);

  useEffect(() => {
    if (pickerMode) {
      setPeopleSearch('');
      setDebouncedPeopleSearch('');
      setSelectedUsers([]);
    }
  }, [pickerMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedPeopleSearch(peopleSearch.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [peopleSearch]);

  const usersQuery = useIdentityUserSearch(debouncedPeopleSearch, Boolean(pickerMode));

  const candidateUsers = useMemo(() => {
    const list = usersQuery.data ?? [];
    const existingIds = new Set(activeChannel?.memberUserIds ?? []);
    return list.filter((u) => {
      if (u.id === scope.effectiveUserId) return false;
      if (pickerMode === 'invite' && existingIds.has(u.id)) return false;
      return true;
    });
  }, [usersQuery.data, activeChannel?.memberUserIds, scope.effectiveUserId, pickerMode]);

  const candidateIds = useMemo(() => candidateUsers.map((u) => u.id), [candidateUsers]);
  const presenceByUserId = usePresenceLookup(pickerMode ? candidateIds : []);

  const pickerOptions: UserPickerOption[] = useMemo(
    () =>
      candidateUsers.map((user) => ({
        user,
        isOnline: Boolean(presenceByUserId[user.id]?.isOnline),
      })),
    [candidateUsers, presenceByUserId],
  );

  // Mutations
  const createMutation = useCreateChannelMutation();
  const findOrCreateDmMutation = useFindOrCreateDmMutation();
  const addMembersMutation = useAddChannelMembersMutation();
  const archiveMutation = useArchiveChannelMutation();
  const removeMemberMutation = useRemoveChannelMemberMutation();
  const deleteMessageMutation = useDeleteMessageMutation(
    activeChannel?.id ?? '',
    activeThreadId,
  );

  const toggleSelectedUser = (user: ResolvedUser) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user],
    );
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.kind === 'delete-message') {
        await deleteMessageMutation.mutateAsync(confirmAction.messageId);
      } else if (confirmAction.kind === 'archive-channel') {
        await archiveMutation.mutateAsync(confirmAction.channelId);
      } else if (confirmAction.kind === 'leave-channel') {
        await removeMemberMutation.mutateAsync({
          channelId: confirmAction.channelId,
          userId: scope.effectiveUserId,
        });
      } else if (confirmAction.kind === 'remove-member') {
        await removeMemberMutation.mutateAsync({
          channelId: confirmAction.channelId,
          userId: confirmAction.userId,
        });
      }
      onConfirmActionChange(null);
    } catch {
      // Handled via mutation onError toast
    }
  };

  const confirmCopy = useMemo(() => {
    if (!confirmAction) return { title: '', description: '' };
    switch (confirmAction.kind) {
      case 'delete-message':
        return {
          title: t('chat.confirmDeleteMsgTitle'),
          description: t('chat.confirmDeleteMsgBody'),
        };
      case 'archive-channel':
        return {
          title: t('chat.confirmArchiveTitle', { channel: confirmAction.channelName }),
          description: t('chat.confirmArchiveBody'),
        };
      case 'leave-channel':
        return {
          title: t('chat.confirmLeaveTitle', { channel: confirmAction.channelName }),
          description: t('chat.confirmLeaveBody'),
        };
      case 'remove-member':
        return {
          title: t('chat.confirmRemoveTitle', { name: confirmAction.userName }),
          description: t('chat.confirmRemoveBody'),
        };
    }
  }, [confirmAction, t]);

  return (
    <>
      <CreateChannelDialog
        open={createOpen}
        onOpenChange={onCreateOpenChange}
        isSubmitting={createMutation.isPending}
        onSubmit={async (values) => {
          const parsed = createChannelCommandSchema.safeParse(values);
          if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message ?? 'Invalid channel details');
            return;
          }
          const created = await createMutation.mutateAsync(parsed.data);
          onCreateOpenChange(false);
          if (created.id) onNavigateToChannel(created.id);
        }}
      />

      <DiscoverChannelsDialog
        open={discoverOpen}
        onOpenChange={onDiscoverOpenChange}
        searchText={discoverSearch}
        onSearchTextChange={setDiscoverSearch}
        channels={discoverQuery.data?.items ?? []}
        joinedIds={joinedChannelIds}
        isLoading={discoverQuery.isLoading}
        joiningChannelId={joiningChannelId}
        canWrite={!isImpersonating}
        onJoinChannel={async (channelId) => {
          setJoiningChannelId(channelId);
          try {
            await addMembersMutation.mutateAsync({
              channelId,
              userIds: [scope.effectiveUserId],
            });
            onDiscoverOpenChange(false);
            onNavigateToChannel(channelId);
          } finally {
            setJoiningChannelId(null);
          }
        }}
      />

      <UserPickerDialog
        open={Boolean(pickerMode)}
        onOpenChange={(open) => {
          if (!open) {
            onNewDmOpenChange(false);
            onInviteOpenChange(false);
          }
        }}
        title={
          pickerMode === 'invite'
            ? t('chat.inviteTitle')
            : t('chat.newDmTitle')
        }
        description={
          pickerMode === 'invite'
            ? t('chat.inviteDesc', { channel: `#${activeChannel?.name ?? ''}` })
            : t('chat.newDmDesc')
        }
        submitLabel={
          pickerMode === 'invite'
            ? t('chat.addMembers')
            : t('chat.startConversation')
        }
        searchText={peopleSearch}
        onSearchTextChange={setPeopleSearch}
        options={pickerOptions}
        selectedUsers={selectedUsers}
        onToggleUser={toggleSelectedUser}
        isLoading={usersQuery.isLoading}
        isSubmitting={
          findOrCreateDmMutation.isPending || addMembersMutation.isPending
        }
        onSubmit={async () => {
          const ids = selectedUsers.map((u) => u.id);
          if (ids.length === 0) return;

          if (pickerMode === 'dm') {
            const dm = await findOrCreateDmMutation.mutateAsync(ids);
            onNewDmOpenChange(false);
            if (dm.id) onNavigateToChannel(dm.id);
          } else if (pickerMode === 'invite' && activeChannel) {
            await addMembersMutation.mutateAsync({
              channelId: activeChannel.id,
              userIds: ids,
            });
            onInviteOpenChange(false);
          }
        }}
      />

      <ChatAttachmentPreviewContainer
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
        onDownload={(att) => void downloadAttachment(att)}
      />

      <ConfirmChatDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => (!open ? onConfirmActionChange(null) : undefined)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        isSubmitting={
          deleteMessageMutation.isPending ||
          archiveMutation.isPending ||
          removeMemberMutation.isPending
        }
        onConfirm={() => void handleConfirm()}
      />
    </>
  );
}
