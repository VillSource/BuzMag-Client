import { Hash, Loader2, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/core/api/contracts';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { cn } from '@/core/utils/cn';
import { formatDate, formatTime } from '@/core/utils/format';
import { ChatEmptyState } from '@/modules/chat/components/chat-empty-state';
import type { ChatSearchHitVM } from '@/modules/chat/types/chat.types';

interface ChatSearchPanelViewProps {
  queryText: string;
  onQueryTextChange: (val: string) => void;
  scopeMode: 'channel' | 'all';
  onScopeModeChange: (mode: 'channel' | 'all') => void;
  hasActiveChannel: boolean;
  hits: ChatSearchHitVM[];
  language: AppLanguage;
  isLoading: boolean;
  onSelectHit: (channelId: string, messageId: string) => void;
  onClose: () => void;
}

export function ChatSearchPanelView({
  queryText,
  onQueryTextChange,
  scopeMode,
  onScopeModeChange,
  hasActiveChannel,
  hits,
  language,
  isLoading,
  onSelectHit,
  onClose,
}: ChatSearchPanelViewProps) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-13 shrink-0 items-center justify-between border-b border-border px-3">
        <div className="flex items-center gap-2">
          <Search className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">{t('chat.searchMessages')}</h3>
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

      <div className="shrink-0 space-y-2 border-b border-border/70 p-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={queryText}
            onChange={(e) => onQueryTextChange(e.target.value)}
            placeholder={t('chat.searchPlaceholder')}
            className="h-8 pl-8 text-xs"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted/70 p-0.5 text-xs">
          <button
            type="button"
            disabled={!hasActiveChannel}
            onClick={() => onScopeModeChange('channel')}
            className={cn(
              'rounded-md px-2 py-1 font-medium transition-colors',
              scopeMode === 'channel'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
              !hasActiveChannel && 'opacity-50',
            )}
          >
            {t('chat.thisChannel')}
          </button>
          <button
            type="button"
            onClick={() => onScopeModeChange('all')}
            className={cn(
              'rounded-md px-2 py-1 font-medium transition-colors',
              scopeMode === 'all'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('chat.allChannels')}
          </button>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1 p-3" viewportClassName="overscroll-contain [&>div]:!block">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : queryText.trim().length === 0 ? (
          <ChatEmptyState
            icon={Search}
            title={t('chat.searchMessages')}
            description={t('chat.noSearchHint')}
          />
        ) : hits.length === 0 ? (
          <ChatEmptyState
            icon={Search}
            title={t('chat.noSearchHits')}
            description={t('chat.noSearchHint')}
          />
        ) : (
          <div className="space-y-2">
            {hits.map(({ hit, author }) => (
              <button
                key={hit.message.id}
                type="button"
                onClick={() => onSelectHit(hit.channelId, hit.message.id)}
                className="w-full rounded-xl border border-border bg-muted/30 p-3 text-left transition-colors hover:bg-muted/70"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <Hash className="size-2.5" />
                    <span>{hit.channelName}</span>
                  </Badge>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDate(hit.message.createdAtUtc, language, 'short')} ·{' '}
                    {formatTime(hit.message.createdAtUtc, language)}
                  </span>
                </div>
                <div className="mb-1 flex items-center gap-1.5">
                  <Avatar className="size-4">
                    {author.imageUrl ? (
                      <AvatarImage src={author.imageUrl} alt={author.displayName} />
                    ) : null}
                    <AvatarFallback className="text-[8px]">{author.initials}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-semibold text-foreground">
                    {author.displayName}
                  </span>
                </div>
                <p className="line-clamp-3 text-xs leading-relaxed text-foreground/90">
                  {hit.message.body}
                </p>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
