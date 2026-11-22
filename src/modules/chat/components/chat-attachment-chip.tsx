import { Download, FileText, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import type { ChatAttachment } from '@/modules/chat/types/chat.types';

interface ChatAttachmentChipProps {
  attachment: ChatAttachment;
  resolvedUrl: string;
  isLoadingUrl?: boolean;
  onPreview: (attachment: ChatAttachment, resolvedUrl: string) => void;
  onDownload: (attachment: ChatAttachment) => void;
}

export function formatFileBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function ChatAttachmentChip({
  attachment,
  resolvedUrl,
  isLoadingUrl = false,
  onPreview,
  onDownload,
}: ChatAttachmentChipProps) {
  const { t } = useTranslation();
  const isImage = attachment.contentType.startsWith('image/');

  if (isImage) {
    return (
      <div className="group/att relative max-w-xs overflow-hidden rounded-lg border border-border bg-muted/40">
        <button
          type="button"
          onClick={() => onPreview(attachment, resolvedUrl)}
          className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isLoadingUrl ? (
            <div className="grid h-36 w-52 place-items-center bg-muted/60">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <img
              src={resolvedUrl}
              alt={attachment.fileName}
              className="max-h-56 w-full object-cover transition-transform duration-200 group-hover/att:scale-[1.01]"
            />
          )}
        </button>
        <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-card/90 px-2.5 py-1.5 text-[11px]">
          <span className="truncate font-medium text-foreground">{attachment.fileName}</span>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onDownload(attachment)}
            aria-label={t('chat.download')}
          >
            <Download className="size-3" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-xs items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 shadow-xs">
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
        <FileText className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-foreground">{attachment.fileName}</p>
        <p className="text-[10px] text-muted-foreground">{formatFileBytes(attachment.sizeBytes)}</p>
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={() => onDownload(attachment)}
        aria-label={t('chat.download')}
      >
        <Download className="size-3.5" />
      </Button>
    </div>
  );
}
