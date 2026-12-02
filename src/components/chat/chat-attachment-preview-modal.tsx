import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { FilePreviewViewport } from "@/components/files/file-preview-viewport"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useFileInlinePreviewUrlQuery } from "@/hooks/use-files-queries"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  formatFileSize,
  isInlinePreviewable,
} from "@/lib/files/file-categories"

function OpenAttachmentPreviewModal({
  file,
  isDownloading,
  onOpenChange,
  onDownload,
}: {
  file: NormalizedFileAsset
  isDownloading?: boolean
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
}) {
  const canPreview = isInlinePreviewable(
    file.originalFileName,
    file.contentType
  )
  const needsPresignedUrl = canPreview && !file.publicUrl
  const urlQuery = useFileInlinePreviewUrlQuery({
    fileId: file.id,
    enabled: needsPresignedUrl,
  })
  const previewUrl = file.publicUrl ?? urlQuery.data ?? null

  return (
    <ChatResponsiveModal
      open
      onOpenChange={onOpenChange}
      title={file.originalFileName}
      description={formatFileSize(file.sizeBytes)}
      desktopMaxWidthClass="sm:max-w-3xl"
      footer={
        <>
          {previewUrl && (
            <Button
              variant="outline"
              render={
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <ExternalLinkIcon className="size-4" />
              Open in new tab
            </Button>
          )}
          <Button disabled={isDownloading} onClick={() => onDownload(file)}>
            {isDownloading ? (
              <Spinner className="size-4" />
            ) : (
              <DownloadIcon className="size-4" />
            )}
            Download
          </Button>
        </>
      }
    >
      <FilePreviewViewport
        file={file}
        previewUrl={previewUrl}
        isLoading={needsPresignedUrl && urlQuery.isLoading}
        isDownloading={isDownloading}
        error={needsPresignedUrl ? urlQuery.error : null}
        onRetry={() => void urlQuery.refetch()}
        onDownload={onDownload}
      />
    </ChatResponsiveModal>
  )
}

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
  if (!file) {
    return null
  }
  return (
    <OpenAttachmentPreviewModal
      file={file}
      isDownloading={isDownloading}
      onOpenChange={onOpenChange}
      onDownload={onDownload}
    />
  )
}
