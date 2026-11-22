import {
  Archive,
  ChevronDown,
  ChevronRight,
  Compass,
  Plus,
  Search,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/core/components/ui/tooltip';
import type { RealtimeConnectionState } from '@/core/realtime/realtime-contracts';
import { cn } from '@/core/utils/cn';
import { ChatChannelRow } from '@/modules/chat/components/chat-channel-row';
import type { ChatChannelListItemVM } from '@/modules/chat/types/chat.types';

interface ChatNavViewProps {
  channels: ChatChannelListItemVM[];
  directMessages: ChatChannelListItemVM[];
  archivedCount: number;
  activeChannelId: string | undefined;
  filterText: string;
  onFilterTextChange: (value: string) => void;
  channelsSectionOpen: boolean;
  dmsSectionOpen: boolean;
  showArchivedChannels: boolean;
  onToggleChannelsSection: () => void;
  onToggleDmsSection: () => void;
  onToggleShowArchived: () => void;
  onSelectChannel: (channelId: string) => void;
  onOpenCreateChannel: () => void;
  onOpenDiscoverChannels: () => void;
  onOpenNewDm: () => void;
  onOpenGlobalSearch: () => void;
  connectionState: RealtimeConnectionState;
  canWrite: boolean;
  className?: string;
}

const CONNECTION_DOT_STYLES: Record<RealtimeConnectionState, string> = {
  connected: 'bg-emerald-500',
  connecting: 'bg-amber-500 animate-pulse',
  reconnecting: 'bg-amber-500 animate-pulse',
  disconnected: 'bg-destructive',
  idle: 'bg-muted-foreground/50',
};

export function ChatNavView({
  channels,
  directMessages,
  archivedCount,
  activeChannelId,
  filterText,
  onFilterTextChange,
  channelsSectionOpen,
  dmsSectionOpen,
  showArchivedChannels,
  onToggleChannelsSection,
  onToggleDmsSection,
  onToggleShowArchived,
  onSelectChannel,
  onOpenCreateChannel,
  onOpenDiscoverChannels,
  onOpenNewDm,
  onOpenGlobalSearch,
  connectionState,
  canWrite,
  className,
}: ChatNavViewProps) {
  const { t } = useTranslation();

  const connectionLabel =
    connectionState === 'connected'
      ? t('chat.connected')
      : connectionState === 'reconnecting'
        ? t('chat.reconnecting')
        : connectionState === 'connecting'
          ? t('chat.connecting')
          : t('chat.disconnected');

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-border bg-sidebar',
        className,
      )}
    >
      {/* Header */}
      <div className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border/70 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-sm font-semibold text-foreground">
            {t('chat.title')}
          </h1>
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                role="status"
                aria-label={connectionLabel}
                className={cn(
                  'inline-block size-2 shrink-0 rounded-full',
                  CONNECTION_DOT_STYLES[connectionState],
                )}
              />
            </TooltipTrigger>
            <TooltipContent side="bottom">{connectionLabel}</TooltipContent>
          </Tooltip>
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onOpenGlobalSearch}
              aria-label={t('chat.searchMessages')}
            >
              <Search className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{t('chat.searchMessages')}</TooltipContent>
        </Tooltip>
      </div>

      {/* Quick Filter */}
      <div className="shrink-0 px-2.5 pt-2.5 pb-1.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={filterText}
            onChange={(e) => onFilterTextChange(e.target.value)}
            placeholder={t('chat.filterPlaceholder')}
            className="h-8 bg-card pl-8 text-xs"
          />
        </div>
      </div>

      {/* 2-Section Nav: Channels & Direct Messages */}
      <ScrollArea className="min-h-0 flex-1 px-2 py-1.5" viewportClassName="overscroll-contain [&>div]:!block">
        <div className="space-y-4 pb-4">
          {/* Section 1: Channels */}
          <section>
            <div className="mb-1 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={onToggleChannelsSection}
                className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
              >
                {channelsSectionOpen ? (
                  <ChevronDown className="size-3" />
                ) : (
                  <ChevronRight className="size-3" />
                )}
                <span>{t('chat.channels')}</span>
              </button>

              <div className="flex items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={onOpenDiscoverChannels}
                      aria-label={t('chat.discoverChannels')}
                    >
                      <Compass className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t('chat.discoverChannels')}</TooltipContent>
                </Tooltip>

                {canWrite ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={onOpenCreateChannel}
                        aria-label={t('chat.createChannel')}
                      >
                        <Plus className="size-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t('chat.createChannel')}</TooltipContent>
                  </Tooltip>
                ) : null}
              </div>
            </div>

            {channelsSectionOpen ? (
              <div className="space-y-0.5">
                {channels.map((item) => (
                  <ChatChannelRow
                    key={item.channel.id}
                    item={item}
                    isActive={item.channel.id === activeChannelId}
                    onSelect={onSelectChannel}
                  />
                ))}

                {archivedCount > 0 ? (
                  <button
                    type="button"
                    onClick={onToggleShowArchived}
                    className="mt-1 flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
                  >
                    <Archive className="size-3" aria-hidden="true" />
                    <span>
                      {showArchivedChannels
                        ? t('chat.hideArchived')
                        : t('chat.showArchived', { count: archivedCount })}
                    </span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Section 2: Direct Messages */}
          <section>
            <div className="mb-1 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={onToggleDmsSection}
                className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
              >
                {dmsSectionOpen ? (
                  <ChevronDown className="size-3" />
                ) : (
                  <ChevronRight className="size-3" />
                )}
                <span>{t('chat.directMessages')}</span>
              </button>

              {canWrite ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={onOpenNewDm}
                      aria-label={t('chat.newDm')}
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t('chat.newDm')}</TooltipContent>
                </Tooltip>
              ) : null}
            </div>

            {dmsSectionOpen ? (
              <div className="space-y-0.5">
                {directMessages.map((item) => (
                  <ChatChannelRow
                    key={item.channel.id}
                    item={item}
                    isActive={item.channel.id === activeChannelId}
                    onSelect={onSelectChannel}
                  />
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </ScrollArea>
    </aside>
  );
}
