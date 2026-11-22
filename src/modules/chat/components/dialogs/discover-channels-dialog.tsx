import { Compass, Hash, Loader2, Search, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { ChatEmptyState } from '@/modules/chat/components/chat-empty-state';
import type { ChatChannel } from '@/modules/chat/types/chat.types';

interface DiscoverChannelsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchText: string;
  onSearchTextChange: (val: string) => void;
  channels: ChatChannel[];
  joinedIds: ReadonlySet<string>;
  isLoading: boolean;
  joiningChannelId: string | null;
  canWrite: boolean;
  onJoinChannel: (channelId: string) => void;
}

export function DiscoverChannelsDialog({
  open,
  onOpenChange,
  searchText,
  onSearchTextChange,
  channels,
  joinedIds,
  isLoading,
  joiningChannelId,
  canWrite,
  onJoinChannel,
}: DiscoverChannelsDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('chat.discoverChannels')}</DialogTitle>
          <DialogDescription>{t('chat.discoverDesc')}</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={searchText}
            onChange={(e) => onSearchTextChange(e.target.value)}
            placeholder={t('chat.searchChannelsPlaceholder')}
            className="pl-9"
            autoFocus
          />
        </div>

        <ScrollArea className="max-h-80">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : channels.length === 0 ? (
            <ChatEmptyState icon={Compass} title={t('chat.noSearchHits')} />
          ) : (
            <div className="space-y-2 pr-2">
              {channels.map((ch) => {
                const isJoined = joinedIds.has(ch.id);
                const isJoining = joiningChannelId === ch.id;
                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Hash className="size-3.5 shrink-0 text-muted-foreground" />
                        <p className="truncate text-sm font-semibold text-foreground">
                          {ch.name}
                        </p>
                      </div>
                      {ch.description ? (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {ch.description}
                        </p>
                      ) : null}
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Users className="size-3" />
                        <span>{t('chat.membersCount', { count: ch.memberCount })}</span>
                      </p>
                    </div>

                    <Button
                      size="sm"
                      variant={isJoined ? 'secondary' : 'default'}
                      disabled={isJoined || isJoining || !canWrite}
                      onClick={() => onJoinChannel(ch.id)}
                    >
                      {isJoining ? <Loader2 className="size-3.5 animate-spin" /> : null}
                      <span>{isJoined ? t('chat.joined') : t('chat.join')}</span>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
