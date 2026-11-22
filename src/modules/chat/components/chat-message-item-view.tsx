import { useEffect, useState, type ReactNode } from 'react';
import {
  Check,
  MessageSquareText,
  Pencil,
  Pin,
  PinOff,
  SmilePlus,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/core/api/contracts';
import { Avatar, AvatarFallback, AvatarImage } from '@/core/components/ui/avatar';
import { Button } from '@/core/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/components/ui/popover';
import { Textarea } from '@/core/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/core/components/ui/tooltip';
import { cn } from '@/core/utils/cn';
import { formatTime } from '@/core/utils/format';
import { CHAT_QUICK_EMOJIS, ChatReactionBar } from '@/modules/chat/components/chat-reaction-bar';
import { ChatReadReceipts } from '@/modules/chat/components/chat-read-receipts';
import type { ChatAttachment, ChatMessageVM } from '@/modules/chat/types/chat.types';

interface ChatMessageItemViewProps {
  vm: ChatMessageVM;
  language: AppLanguage;
  isEditing: boolean;
  canWrite: boolean;
  hideThreadButton?: boolean;
  renderAttachment: (attachment: ChatAttachment) => ReactNode;
  onStartEdit: (messageId: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, nextBody: string) => void;
  onRequestDelete: (messageId: string) => void;
  onTogglePin: (messageId: string, shouldPin: boolean) => void;
  onToggleReaction: (messageId: string, emoji: string, currentlyReacted: boolean) => void;
  onOpenThread?: (messageId: string) => void;
}

export function ChatMessageItemView({
  vm,
  language,
  isEditing,
  canWrite,
  hideThreadButton = false,
  renderAttachment,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRequestDelete,
  onTogglePin,
  onToggleReaction,
  onOpenThread,
}: ChatMessageItemViewProps) {
  const { t } = useTranslation();
  const {
    message,
    author,
    isGroupedWithPrev,
    dateDividerLabel,
    showUnreadDivider,
    seenBy,
    canEdit,
    canDelete,
    canPin,
  } = vm;

  const [draftBody, setDraftBody] = useState(message.body);

  useEffect(() => {
    if (isEditing) {
      setDraftBody(message.body);
    }
  }, [isEditing, message.body]);

  const timeLabel = formatTime(message.createdAtUtc, language);

  return (
    <div id={`chat-msg-${message.id}`}>
      {dateDividerLabel ? (
        <div className="my-3 flex items-center gap-3 px-4">
          <div className="h-px flex-1 bg-border" />
          <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            {dateDividerLabel}
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>
      ) : null}

      {showUnreadDivider ? (
        <div className="my-2 flex items-center gap-2 px-4">
          <div className="h-px flex-1 bg-destructive/60" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-destructive">
            {t('chat.newMessagesDivider')}
          </span>
          <div className="h-px flex-1 bg-destructive/60" />
        </div>
      ) : null}

      <div
        className={cn(
          'group relative flex items-start gap-3 px-4 py-1 transition-colors hover:bg-muted/45',
          !isGroupedWithPrev && 'mt-2 pt-1.5',
          message.isPinned && 'bg-primary/[0.04]',
          message.status === 'sending' && 'opacity-70',
        )}
      >
        {/* Left Avatar / Compact Time Gutter */}
        <div className="w-9 shrink-0 pt-0.5">
          {!isGroupedWithPrev ? (
            <Avatar className="size-8">
              {author.imageUrl ? (
                <AvatarImage src={author.imageUrl} alt={author.displayName} />
              ) : null}
              <AvatarFallback className="text-xs">{author.initials}</AvatarFallback>
            </Avatar>
          ) : (
            <span className="hidden select-none text-[10px] text-muted-foreground group-hover:block">
              {timeLabel}
            </span>
          )}
        </div>

        {/* Message Body */}
        <div className="min-w-0 flex-1">
          {!isGroupedWithPrev ? (
            <div className="mb-0.5 flex flex-wrap items-baseline gap-2">
              <span className="text-xs font-semibold text-foreground">
                {author.displayName}
              </span>
              <span className="text-[11px] text-muted-foreground">{timeLabel}</span>
              {message.isPinned ? (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-primary">
                  <Pin className="size-3" aria-hidden="true" />
                </span>
              ) : null}
            </div>
          ) : null}

          {message.isDeleted ? (
            <p className="text-xs italic text-muted-foreground">
              {t('chat.deletedMessage')}
            </p>
          ) : isEditing ? (
            <div className="mt-1 space-y-1.5">
              <Textarea
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    onCancelEdit();
                  } else if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (draftBody.trim()) onSaveEdit(message.id, draftBody.trim());
                  }
                }}
                rows={2}
                className="min-h-14 text-sm"
                autoFocus
              />
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  onClick={() => {
                    if (draftBody.trim()) onSaveEdit(message.id, draftBody.trim());
                  }}
                  disabled={!draftBody.trim()}
                >
                  <Check className="size-3.5" />
                  <span>{t('common.save')}</span>
                </Button>
                <Button size="sm" variant="ghost" onClick={onCancelEdit}>
                  <X className="size-3.5" />
                  <span>{t('common.cancel')}</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {message.body ? (
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                  {message.body}
                  {message.isEdited ? (
                    <span className="ml-1.5 text-[10px] text-muted-foreground">
                      {t('chat.edited')}
                    </span>
                  ) : null}
                </p>
              ) : null}

              {message.attachments.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {message.attachments.map((att, idx) => (
                    <div key={att.id ?? att.fileAssetId ?? `${att.fileName}-${idx}`}>
                      {renderAttachment(att)}
                    </div>
                  ))}
                </div>
              ) : null}

              <ChatReactionBar
                reactions={message.reactions}
                canReact={canWrite}
                onToggleReaction={(emoji, reacted) =>
                  onToggleReaction(message.id, emoji, reacted)
                }
              />

              {!hideThreadButton && message.replyCount > 0 && onOpenThread ? (
                <button
                  type="button"
                  onClick={() => onOpenThread(message.id)}
                  className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-muted"
                >
                  <MessageSquareText className="size-3.5" aria-hidden="true" />
                  <span>{t('chat.replyCount', { count: message.replyCount })}</span>
                </button>
              ) : null}
            </>
          )}

          <ChatReadReceipts seenBy={seenBy} />
        </div>

        {/* Hover Floating Action Bar */}
        {!message.isDeleted && !isEditing && message.status !== 'sending' ? (
          <div className="pointer-events-none absolute -top-3 right-4 z-10 flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5 opacity-0 shadow-sm transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100">
            {canWrite ? (
              <Popover>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t('chat.addReaction')}
                      >
                        <SmilePlus className="size-3.5" />
                      </Button>
                    </PopoverTrigger>
                  </TooltipTrigger>
                  <TooltipContent>{t('chat.addReaction')}</TooltipContent>
                </Tooltip>
                <PopoverContent align="end" className="w-auto p-1.5">
                  <div className="flex items-center gap-1">
                    {CHAT_QUICK_EMOJIS.map((emoji) => {
                      const existing = message.reactions.find((r) => r.emoji === emoji);
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() =>
                            onToggleReaction(message.id, emoji, Boolean(existing?.reactedByMe))
                          }
                          className="grid size-7 place-items-center rounded-md text-base hover:bg-muted"
                        >
                          {emoji}
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            ) : null}

            {!hideThreadButton && onOpenThread ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onOpenThread(message.id)}
                    aria-label={t('chat.replyInThread')}
                  >
                    <MessageSquareText className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('chat.replyInThread')}</TooltipContent>
              </Tooltip>
            ) : null}

            {canPin ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onTogglePin(message.id, !message.isPinned)}
                    aria-label={message.isPinned ? t('chat.unpin') : t('chat.pin')}
                  >
                    {message.isPinned ? (
                      <PinOff className="size-3.5" />
                    ) : (
                      <Pin className="size-3.5" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {message.isPinned ? t('chat.unpin') : t('chat.pin')}
                </TooltipContent>
              </Tooltip>
            ) : null}

            {canEdit ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onStartEdit(message.id)}
                    aria-label={t('chat.edit')}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('chat.edit')}</TooltipContent>
              </Tooltip>
            ) : null}

            {canDelete ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onRequestDelete(message.id)}
                    aria-label={t('chat.delete')}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('chat.delete')}</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
