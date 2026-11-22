import { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Hash,
  Lock,
  LogOut,
  Pencil,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { cn } from '@/core/utils/cn';
import type { ChatChannel, ChatMemberVM } from '@/modules/chat/types/chat.types';

interface ChatInfoPanelViewProps {
  channel: ChatChannel;
  displayTitle: string;
  members: ChatMemberVM[];
  canEditChannel: boolean;
  canArchiveOrRestore: boolean;
  canInviteMembers: boolean;
  canLeaveChannel: boolean;
  isUpdating: boolean;
  onSaveChannel: (payload: { name: string; description: string | null; isPrivate: boolean }) => void;
  onArchiveChannel: () => void;
  onRestoreChannel: () => void;
  onOpenInvite: () => void;
  onRemoveMember: (userId: string, displayName: string) => void;
  onLeaveChannel: () => void;
  onClose: () => void;
}

export function ChatInfoPanelView({
  channel,
  displayTitle,
  members,
  canEditChannel,
  canArchiveOrRestore,
  canInviteMembers,
  canLeaveChannel,
  isUpdating,
  onSaveChannel,
  onArchiveChannel,
  onRestoreChannel,
  onOpenInvite,
  onRemoveMember,
  onLeaveChannel,
  onClose,
}: ChatInfoPanelViewProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(channel.name);
  const [description, setDescription] = useState(channel.description ?? '');
  const [isPrivate, setIsPrivate] = useState(channel.isPrivate);

  useEffect(() => {
    setName(channel.name);
    setDescription(channel.description ?? '');
    setIsPrivate(channel.isPrivate);
    setEditing(false);
  }, [channel]);

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-13 shrink-0 items-center justify-between border-b border-border px-3">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">{t('chat.channelInfo')}</h3>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <X className="size-4" />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1 p-4" viewportClassName="overscroll-contain [&>div]:!block">
        <div className="space-y-5">
          {/* Metadata / Edit Card */}
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            {editing ? (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="edit-ch-name">{t('chat.channelName')}</Label>
                  <Input
                    id="edit-ch-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-ch-desc">{t('chat.channelDescription')}</Label>
                  <Textarea
                    id="edit-ch-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="edit-ch-private">{t('chat.privateToggleLabel')}</Label>
                  <Switch
                    id="edit-ch-private"
                    checked={isPrivate}
                    onCheckedChange={setIsPrivate}
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button
                    size="sm"
                    disabled={!name.trim() || isUpdating}
                    onClick={() => {
                      onSaveChannel({
                        name: name.trim(),
                        description: description.trim() || null,
                        isPrivate,
                      });
                      setEditing(false);
                    }}
                  >
                    {t('common.save')}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {!channel.isDirectMessage ? (
                      channel.isPrivate ? (
                        <Lock className="size-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <Hash className="size-4 shrink-0 text-muted-foreground" />
                      )
                    ) : null}
                    <h4 className="truncate text-sm font-semibold text-foreground">
                      {displayTitle}
                    </h4>
                  </div>
                  {canEditChannel && !channel.isDirectMessage ? (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setEditing(true)}
                      aria-label={t('chat.editChannel')}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  ) : null}
                </div>

                {channel.description ? (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {channel.description}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-1.5">
                  {!channel.isDirectMessage ? (
                    <Badge variant="outline">
                      {channel.isPrivate ? t('chat.privateChannel') : t('chat.publicChannel')}
                    </Badge>
                  ) : null}
                  {channel.isArchived ? (
                    <Badge variant="warning">{t('chat.archived')}</Badge>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {/* Members List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('chat.membersCount', { count: members.length })}
              </span>
              {canInviteMembers && !channel.isDirectMessage && !channel.isArchived ? (
                <Button size="sm" variant="outline" onClick={onOpenInvite} className="h-7 gap-1 px-2 text-xs">
                  <UserPlus className="size-3.5" />
                  <span>{t('chat.inviteMembers')}</span>
                </Button>
              ) : null}
            </div>

            <div className="space-y-1">
              {members.map((member) => (
                <div
                  key={member.user.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="relative shrink-0">
                      <Avatar className="size-7">
                        {member.user.imageUrl ? (
                          <AvatarImage src={member.user.imageUrl} alt={member.user.displayName} />
                        ) : null}
                        <AvatarFallback className="text-[10px]">
                          {member.user.initials}
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className={cn(
                          'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card',
                          member.isOnline ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                        )}
                      />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">
                        {member.user.displayName}
                      </p>
                      {member.user.email ? (
                        <p className="truncate text-[10px] text-muted-foreground">
                          {member.user.email}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {member.role !== 'member' ? (
                      <Badge variant="secondary" className="text-[9px]">
                        {member.role}
                      </Badge>
                    ) : null}
                    {member.canRemove ? (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onRemoveMember(member.user.id, member.user.displayName)}
                        aria-label={t('chat.removeMember')}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <UserMinus className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Channel Lifecycle Actions */}
          {!channel.isDirectMessage && (canArchiveOrRestore || canLeaveChannel) ? (
            <div className="space-y-2 border-t border-border pt-4">
              {canArchiveOrRestore ? (
                channel.isArchived ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onRestoreChannel}
                    className="w-full justify-start gap-2"
                  >
                    <ArchiveRestore className="size-4" />
                    <span>{t('chat.restoreChannel')}</span>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onArchiveChannel}
                    className="w-full justify-start gap-2 text-destructive hover:text-destructive"
                  >
                    <Archive className="size-4" />
                    <span>{t('chat.archiveChannel')}</span>
                  </Button>
                )
              ) : null}

              {canLeaveChannel ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLeaveChannel}
                  className="w-full justify-start gap-2 text-destructive hover:text-destructive"
                >
                  <LogOut className="size-4" />
                  <span>{t('chat.leaveChannel')}</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  );
}
