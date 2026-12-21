import { FilePreviewDialog } from "@/components/files/file-preview-dialog"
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
}: ChatAttachmentPreviewModalProps) {
  return (
    <FilePreviewDialog
      file={file}
      subtitle={file ? formatFileSize(file.sizeBytes) : undefined}
      isDownloading={isDownloading}
      onOpenChange={onOpenChange}
      onDownload={onDownload}
    />
  )
}
