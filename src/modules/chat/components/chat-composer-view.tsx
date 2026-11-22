import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import {
  ArchiveRestore,
  FileText,
  Loader2,
  Paperclip,
  SendHorizontal,
  ShieldAlert,
  Smile,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/components/ui/popover';
import { Textarea } from '@/core/components/ui/textarea';
import { cn } from '@/core/utils/cn';
import { formatFileBytes } from '@/modules/chat/components/chat-attachment-chip';
import { CHAT_QUICK_EMOJIS } from '@/modules/chat/components/chat-reaction-bar';
import type { ChatStagedAttachment } from '@/modules/chat/types/chat.types';

interface ChatComposerViewProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onFilesAdded: (files: File[]) => void;
  onRemoveStagedAttachment: (localId: string) => void;
  stagedAttachments: ChatStagedAttachment[];
  placeholder: string;
  typingLabel: string | null;
  isImpersonating: boolean;
  isArchived: boolean;
  canRestoreArchived: boolean;
  onRestoreArchived?: () => void;
  isDraftSaving?: boolean;
  isSending?: boolean;
  compact?: boolean;
}

export function ChatComposerView({
  value,
  onChange,
  onSend,
  onFilesAdded,
  onRemoveStagedAttachment,
  stagedAttachments,
  placeholder,
  typingLabel,
  isImpersonating,
  isArchived,
  canRestoreArchived,
  onRestoreArchived,
  isDraftSaving = false,
  isSending = false,
  compact = false,
}: ChatComposerViewProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const hasUploading = stagedAttachments.some((a) => a.status === 'uploading');
  const hasReadyAttachments = stagedAttachments.some((a) => a.status === 'ready');
  const canSubmit =
    !isImpersonating &&
    !isArchived &&
    !isSending &&
    !hasUploading &&
    (value.trim().length > 0 || hasReadyAttachments);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isImpersonating || isArchived) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFilesAdded(files);
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (isImpersonating || isArchived) return;
    const items = Array.from(event.clipboardData?.items ?? []);
    const imageFiles = items
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (imageFiles.length > 0) {
      onFilesAdded(imageFiles);
    }
  };

  if (isImpersonating) {
    return (
      <div className="shrink-0 border-t border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <ShieldAlert className="size-4 shrink-0 text-warning" aria-hidden="true" />
          <span>{t('chat.impersonationBanner')}</span>
        </div>
      </div>
    );
  }

  if (isArchived) {
    return (
      <div className="shrink-0 border-t border-border bg-muted/40 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <span>{t('chat.archivedBanner')}</span>
          {canRestoreArchived && onRestoreArchived ? (
            <Button size="sm" variant="outline" onClick={onRestoreArchived}>
              <ArchiveRestore className="size-3.5" />
              <span>{t('chat.restoreChannel')}</span>
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'shrink-0 border-t border-border bg-card/60 px-3 pt-1.5 pb-3',
        compact && 'px-3 pb-2.5',
      )}
    >
      {/* Live Typing Indicator */}
      <div className="flex min-h-4 items-center justify-between px-1 pb-1 text-[11px] text-muted-foreground">
        <span className="truncate">{typingLabel ?? ''}</span>
        {isDraftSaving ? (
          <span className="shrink-0 text-[10px] opacity-80">{t('common.saving')}</span>
        ) : null}
      </div>

      {/* Staged Attachments */}
      {stagedAttachments.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2">
          {stagedAttachments.map((item) => (
            <div
              key={item.localId}
              className={cn(
                'flex max-w-52 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs',
                item.status === 'error'
                  ? 'border-destructive/50 bg-destructive/10 text-destructive'
                  : 'border-border bg-card text-foreground',
              )}
            >
              {item.status === 'uploading' ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
              ) : (
                <FileText className="size-3.5 shrink-0 text-primary" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{item.file.name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {item.status === 'error'
                    ? item.error ?? t('chat.uploadFailed')
                    : formatFileBytes(item.file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRemoveStagedAttachment(item.localId)}
                aria-label={t('common.close')}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Composer Box */}
      <div
        className={cn(
          'rounded-xl border border-input bg-card p-1.5 shadow-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20',
          isDragging && 'border-primary bg-primary/5',
        )}
      >
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSubmit) onSend();
            }
          }}
          rows={compact ? 1 : 2}
          placeholder={placeholder}
          className="min-h-9 resize-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none focus-visible:ring-0"
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length > 0) onFilesAdded(files);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => fileInputRef.current?.click()}
              aria-label={t('chat.attachFile')}
            >
              <Paperclip className="size-4" />
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('chat.addReaction')}
                >
                  <Smile className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-1.5">
                <div className="flex items-center gap-1">
                  {CHAT_QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onChange(value + emoji)}
                      className="grid size-7 place-items-center rounded-md text-base hover:bg-muted"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <Button
            type="button"
            size="sm"
            disabled={!canSubmit}
            onClick={onSend}
            className="gap-1.5"
          >
            {isSending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <SendHorizontal className="size-3.5" />
            )}
            <span>{t('chat.send')}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
