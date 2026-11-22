import { Loader2, Pin, PinOff, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/core/api/contracts';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Button } from '@/core/components/ui/button';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { formatDate, formatTime } from '@/core/utils/format';
import { ChatEmptyState } from '@/modules/chat/components/chat-empty-state';
import type { ChatPinVM } from '@/modules/chat/types/chat.types';

interface ChatPinsPanelViewProps {
  pins: ChatPinVM[];
  language: AppLanguage;
  isLoading: boolean;
  onUnpin: (messageId: string) => void;
  onClose: () => void;
}

export function ChatPinsPanelView({
  pins,
  language,
  isLoading,
  onUnpin,
  onClose,
}: ChatPinsPanelViewProps) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-13 shrink-0 items-center justify-between border-b border-border px-3">
        <div className="flex items-center gap-2">
          <Pin className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">{t('chat.pinnedMessages')}</h3>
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

      <ScrollArea className="min-h-0 flex-1 p-3" viewportClassName="overscroll-contain [&>div]:!block">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : pins.length === 0 ? (
          <ChatEmptyState
            icon={Pin}
            title={t('chat.noPins')}
            description={t('chat.noPinsHint')}
          />
        ) : (
          <div className="space-y-2.5">
            {pins.map(({ message, author, canUnpin }) => (
              <div
                key={message.id}
                className="rounded-xl border border-border bg-muted/30 p-3"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Avatar className="size-6">
                      {author.imageUrl ? (
                        <AvatarImage src={author.imageUrl} alt={author.displayName} />
                      ) : null}
                      <AvatarFallback className="text-[10px]">
                        {author.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {author.displayName}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatDate(message.createdAtUtc, language, 'short')} ·{' '}
                        {formatTime(message.createdAtUtc, language)}
                      </p>
                    </div>
                  </div>

                  {canUnpin ? (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => onUnpin(message.id)}
                      aria-label={t('chat.unpin')}
                    >
                      <PinOff className="size-3.5" />
                    </Button>
                  ) : null}
                </div>

                <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">
                  {message.body || message.attachments[0]?.fileName || ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
