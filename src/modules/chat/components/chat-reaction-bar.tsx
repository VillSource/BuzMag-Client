import { SmilePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/components/ui/popover';
import { cn } from '@/core/utils/cn';
import type { ChatReactionGroup } from '@/modules/chat/types/chat.types';

export const CHAT_QUICK_EMOJIS = ['👍', '❤️', '😂', '🎉', '👀', '🚀', '✅', '🙏'] as const;

interface ChatReactionBarProps {
  reactions: ChatReactionGroup[];
  canReact: boolean;
  onToggleReaction: (emoji: string, currentlyReacted: boolean) => void;
}

export function ChatReactionBar({
  reactions,
  canReact,
  onToggleReaction,
}: ChatReactionBarProps) {
  const { t } = useTranslation();

  if (reactions.length === 0) return null;

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1">
      {reactions.map((reaction) => (
        <button
          key={reaction.emoji}
          type="button"
          disabled={!canReact}
          onClick={() => onToggleReaction(reaction.emoji, reaction.reactedByMe)}
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors',
            reaction.reactedByMe
              ? 'border-primary/40 bg-primary/10 text-primary font-medium'
              : 'border-border bg-muted/60 text-foreground/85 hover:bg-muted',
            !canReact && 'cursor-default opacity-80',
          )}
        >
          <span>{reaction.emoji}</span>
          <span className="tabular text-[11px]">{reaction.count}</span>
        </button>
      ))}

      {canReact ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={t('chat.addReaction')}
              className="inline-flex size-6 items-center justify-center rounded-full border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground"
            >
              <SmilePlus className="size-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-1.5">
            <div className="flex items-center gap-1">
              {CHAT_QUICK_EMOJIS.map((emoji) => {
                const existing = reactions.find((r) => r.emoji === emoji);
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onToggleReaction(emoji, Boolean(existing?.reactedByMe))}
                    className="grid size-7 place-items-center rounded-md text-base transition-colors hover:bg-muted"
                  >
                    {emoji}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}
