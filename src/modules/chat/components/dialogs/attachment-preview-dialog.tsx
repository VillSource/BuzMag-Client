import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { formatFileBytes } from '@/modules/chat/components/chat-attachment-chip';
import type { ChatAttachment } from '@/modules/chat/types/chat.types';

interface AttachmentPreviewDialogProps {
  attachment: ChatAttachment | null;
  resolvedUrl: string | null;
  onClose: () => void;
  onDownload: (attachment: ChatAttachment) => void;
}

export function AttachmentPreviewDialog({
  attachment,
  resolvedUrl,
  onClose,
  onDownload,
}: AttachmentPreviewDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={Boolean(attachment)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-6">
            {attachment?.fileName ?? ''}
          </DialogTitle>
        </DialogHeader>

        {attachment && resolvedUrl ? (
          <div className="flex max-h-[65dvh] items-center justify-center overflow-hidden rounded-lg bg-muted/40 p-2">
            <img
              src={resolvedUrl}
              alt={attachment.fileName}
              className="max-h-[60dvh] w-auto rounded object-contain"
            />
          </div>
        ) : null}

        <DialogFooter className="items-center sm:justify-between">
          <span className="text-xs text-muted-foreground">
            {attachment ? formatFileBytes(attachment.sizeBytes) : ''}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              {t('common.close')}
            </Button>
            {attachment ? (
              <Button onClick={() => onDownload(attachment)}>
                <Download className="size-4" />
                <span>{t('chat.download')}</span>
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
