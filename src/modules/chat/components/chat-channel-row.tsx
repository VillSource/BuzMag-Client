import { Archive, Hash, Lock, Users } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import type { ChatChannelListItemVM } from '@/modules/chat/types/chat.types';

interface ChatChannelRowProps {
  item: ChatChannelListItemVM;
  isActive: boolean;
  onSelect: (channelId: string) => void;
}

export function ChatChannelRow({ item, isActive, onSelect }: ChatChannelRowProps) {
  const { channel, displayTitle, peerUsers, isOnline } = item;
  const hasUnread = channel.unreadCount > 0;
  const primaryPeer = peerUsers[0];

  return (
    <button
      type="button"
      onClick={() => onSelect(channel.id)}
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition-colors',
        isActive
          ? 'bg-primary/12 text-primary font-medium'
          : 'text-foreground/85 hover:bg-muted/80 hover:text-foreground',
      )}
    >
      {channel.isDirectMessage ? (
        <span className="relative shrink-0">
          {channel.kind === 'group_dm' ? (
            <span className="grid size-6 place-items-center rounded-full bg-primary/12 text-primary">
              <Users className="size-3.5" aria-hidden="true" />
            </span>
          ) : (
            <Avatar className="size-6">
              {primaryPeer?.imageUrl ? (
                <AvatarImage src={primaryPeer.imageUrl} alt={displayTitle} />
              ) : null}
              <AvatarFallback className="text-[10px]">
                {primaryPeer?.initials ?? displayTitle.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          {channel.kind === 'dm' ? (
            <span
              aria-hidden="true"
              className={cn(
                'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-sidebar',
                isOnline ? 'bg-emerald-500' : 'bg-muted-foreground/40',
              )}
            />
          ) : null}
        </span>
      ) : (
        <span
          className={cn(
            'grid size-5 shrink-0 place-items-center rounded-md',
            isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
          )}
        >
          {channel.isArchived ? (
            <Archive className="size-3.5" aria-hidden="true" />
          ) : channel.isPrivate ? (
            <Lock className="size-3.5" aria-hidden="true" />
          ) : (
            <Hash className="size-3.5" aria-hidden="true" />
          )}
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block truncate',
            hasUnread && !isActive && 'font-semibold text-foreground',
            channel.isArchived && 'line-through opacity-65',
          )}
        >
          {displayTitle}
        </span>
        {channel.isDirectMessage && item.subtitle ? (
          <span className="block truncate text-[10px] text-muted-foreground">
            {item.subtitle}
          </span>
        ) : null}
      </span>

      {hasUnread ? (
        <Badge variant="count" className="h-4 min-w-4 shrink-0 px-1 text-[9px] leading-none">
          {channel.unreadCount > 99 ? '99+' : channel.unreadCount}
        </Badge>
      ) : null}
    </button>
  );
}
