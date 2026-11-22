import { useAttachmentInlineUrlQuery } from '@/modules/chat/hooks/use-chat-queries';
import { ChatAttachmentChip } from '@/modules/chat/components/chat-attachment-chip';
import { AttachmentPreviewDialog } from '@/modules/chat/components/dialogs/attachment-preview-dialog';
import type { ChatAttachment } from '@/modules/chat/types/chat.types';

interface ChatAttachmentContainerProps {
  attachment: ChatAttachment;
  onPreview: (attachment: ChatAttachment) => void;
  onDownload: (attachment: ChatAttachment) => void;
}

export function ChatAttachmentContainer({
  attachment,
  onPreview,
  onDownload,
}: ChatAttachmentContainerProps) {
  const isImage = attachment.contentType.startsWith('image/');
  const { data: inlineUrl, isLoading } = useAttachmentInlineUrlQuery(
    attachment.fileAssetId,
    attachment.url,
    isImage,
  );

  return (
    <ChatAttachmentChip
      attachment={attachment}
      resolvedUrl={inlineUrl ?? attachment.url}
      isLoadingUrl={isImage && isLoading && !attachment.url}
      onPreview={(att) => onPreview(att)}
      onDownload={onDownload}
    />
  );
}

interface ChatAttachmentPreviewContainerProps {
  attachment: ChatAttachment | null;
  onClose: () => void;
  onDownload: (attachment: ChatAttachment) => void;
}

export function ChatAttachmentPreviewContainer({
  attachment,
  onClose,
  onDownload,
}: ChatAttachmentPreviewContainerProps) {
  const isImage = Boolean(attachment?.contentType.startsWith('image/'));
  const { data: inlineUrl } = useAttachmentInlineUrlQuery(
    attachment?.fileAssetId ?? null,
    attachment?.url ?? '',
    Boolean(attachment) && isImage,
  );

  return (
    <AttachmentPreviewDialog
      attachment={attachment}
      resolvedUrl={inlineUrl ?? attachment?.url ?? null}
      onClose={onClose}
      onDownload={onDownload}
    />
  );
}
