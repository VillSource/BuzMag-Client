import { FilePreviewDialog } from "@/components/files/file-preview-dialog"
import { useChatFileMetadata } from "@/hooks/use-chat-attachment-download"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize } from "@/lib/files/file-categories"

export interface ChatAttachmentPreviewModalProps {
  file: NormalizedFileAsset | null
  isDownloading?: boolean
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
}

export function ChatAttachmentPreviewModal({
  file,
  isDownloading,
  onOpenChange,
  onDownload,
}: Readonly<ChatAttachmentPreviewModalProps>) {
  const { data: serverAsset } = useChatFileMetadata(file?.id, Boolean(file))
  const resolvedFile =
    file && serverAsset
      ? {
          ...file,
          ...serverAsset,
          publicUrl: serverAsset.publicUrl ?? file.publicUrl,
          sizeBytes:
            serverAsset.sizeBytes > 0 ? serverAsset.sizeBytes : file.sizeBytes,
        }
      : file

  return (
    <FilePreviewDialog
      file={resolvedFile}
      subtitle={resolvedFile ? formatFileSize(resolvedFile.sizeBytes) : undefined}
      isDownloading={isDownloading}
      onOpenChange={onOpenChange}
      onDownload={onDownload}
    />
  )
}
