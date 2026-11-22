import {
  Archive,
  ArrowLeft,
  Hash,
  Lock,
  Pin,
  Search,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/core/components/ui/tooltip';
import type { ResolvedUser } from '@/core/identity/identity.types';
import { cn } from '@/core/utils/cn';
import type { ChatChannel, ChatRightPanelMode } from '@/modules/chat/types/chat.types';

interface ChatHeaderViewProps {
  channel: ChatChannel;
  displayTitle: string;
  peerUsers: ResolvedUser[];
  isPeerOnline: boolean;
  activePanel: ChatRightPanelMode | undefined;
  onTogglePanel: (panel: ChatRightPanelMode) => void;
  onMobileBack: () => void;
}

export function ChatHeaderView({
  channel,
  displayTitle,
  peerUsers,
  isPeerOnline,
  activePanel,
  onTogglePanel,
  onMobileBack,
}: ChatHeaderViewProps) {
  const { t } = useTranslation();
  const primaryPeer = peerUsers[0];

  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/85 px-3 backdrop-blur">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onMobileBack}
          aria-label={t('chat.channels')}
          className="lg:hidden"
        >
          <ArrowLeft className="size-4" />
        </Button>

        {channel.isDirectMessage ? (
          <span className="relative shrink-0">
            {channel.kind === 'group_dm' ? (
              <span className="grid size-7 place-items-center rounded-full bg-primary/12 text-primary">
                <Users className="size-4" aria-hidden="true" />
              </span>
            ) : (
              <Avatar className="size-7">
                {primaryPeer?.imageUrl ? (
                  <AvatarImage src={primaryPeer.imageUrl} alt={displayTitle} />
                ) : null}
                <AvatarFallback className="text-[11px]">
                  {primaryPeer?.initials ?? displayTitle.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            )}
            {channel.kind === 'dm' ? (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card',
                  isPeerOnline ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                )}
              />
            ) : null}
          </span>
        ) : (
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
            {channel.isArchived ? (
              <Archive className="size-4" aria-hidden="true" />
            ) : channel.isPrivate ? (
              <Lock className="size-4" aria-hidden="true" />
            ) : (
              <Hash className="size-4" aria-hidden="true" />
            )}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {displayTitle}
            </h2>
            {channel.isArchived ? (
              <Badge variant="warning" className="shrink-0">
                {t('chat.archived')}
              </Badge>
            ) : null}
            {channel.kind === 'dm' ? (
              <span className="hidden text-[11px] text-muted-foreground sm:inline">
                · {isPeerOnline ? t('chat.online') : t('chat.offline')}
              </span>
            ) : null}
          </div>
          {channel.description ? (
            <p className="truncate text-[11px] text-muted-foreground">
              {channel.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={activePanel === 'pins' ? 'secondary' : 'ghost'}
              size="icon-sm"
              onClick={() => onTogglePanel('pins')}
              aria-label={t('chat.pinnedMessages')}
            >
              <Pin className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('chat.pinnedMessages')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={activePanel === 'search' ? 'secondary' : 'ghost'}
              size="icon-sm"
              onClick={() => onTogglePanel('search')}
              aria-label={t('chat.searchMessages')}
            >
              <Search className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('chat.searchMessages')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={activePanel === 'info' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onTogglePanel('info')}
              aria-label={t('chat.channelInfo')}
              className="gap-1.5 px-2"
            >
              <Users className="size-4" />
              <span className="tabular text-xs font-medium">{channel.memberCount}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('chat.channelInfo')}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
