import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useFileInlinePreviewUrlQuery } from "@/hooks/use-files-queries"
import {
  formatApiErrorMessage,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import {
  formatFileSize,
  isImageFile,
  isInlinePreviewable,
} from "@/lib/files/file-categories"

function AttachmentPreviewContent({
  file,
  previewUrl,
  isLoading,
  error,
  onDownload,
}: {
  file: NormalizedFileAsset
  previewUrl: string | null
  isLoading: boolean
  error: unknown
  onDownload: (file: NormalizedFileAsset) => void
}) {
  const canPreview = isInlinePreviewable(file.originalFileName, file.contentType)
  const isImage = isImageFile(file.originalFileName, file.contentType)

  if (!canPreview) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border bg-muted/30 p-6 text-center">
        <FileTypeIcon
          fileName={file.originalFileName}
          category={file.category}
          size="lg"
        />
        <p className="text-sm font-medium">
          Preview is not available for this file type ({file.contentType}).
        </p>
        <Button size="sm" onClick={() => onDownload(file)}>
          <DownloadIcon className="size-4" />
          Download file
        </Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-xl border bg-muted/20">
        <Spinner className="size-6" />
        <span className="text-xs text-muted-foreground">
          Preparing preview...
        </span>
      </div>
    )
  }

  if (error || !previewUrl) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Preview unavailable</AlertTitle>
        <AlertDescription>
          {formatApiErrorMessage(error, "Unable to fetch preview URL.")}
        </AlertDescription>
      </Alert>
    )
  }

  if (isImage) {
    return (
      <div className="flex max-h-[60vh] items-center justify-center overflow-hidden rounded-xl border bg-muted/30 p-2">
        <img
          src={previewUrl}
          alt={file.originalFileName}
          className="max-h-[56vh] max-w-full rounded-lg object-contain"
        />
      </div>
    )
  }

  return (
    <div className="h-[60vh] overflow-hidden rounded-xl border bg-muted/20">
      <iframe
        src={previewUrl}
        title={file.originalFileName}
        sandbox="allow-same-origin"
        className="h-full w-full border-0"
      />
    </div>
  )
}

function OpenAttachmentPreviewModal({
  file,
  onOpenChange,
  onDownload,
}: {
  file: NormalizedFileAsset
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
}) {
  const canPreview = isInlinePreviewable(file.originalFileName, file.contentType)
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
          <Button onClick={() => onDownload(file)}>
            <DownloadIcon className="size-4" />
            Download
          </Button>
        </>
      }
    >
      <AttachmentPreviewContent
        file={file}
        previewUrl={previewUrl}
        isLoading={needsPresignedUrl && urlQuery.isLoading}
        error={needsPresignedUrl ? urlQuery.error : null}
        onDownload={onDownload}
      />
    </ChatResponsiveModal>
  )
}

export interface ChatAttachmentPreviewModalProps {
  file: NormalizedFileAsset | null
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
}

export function ChatAttachmentPreviewModal({
  file,
  onOpenChange,
  onDownload,
}: ChatAttachmentPreviewModalProps) {
  if (!file) {
    return null
  }
  return (
    <OpenAttachmentPreviewModal
      file={file}
      onOpenChange={onOpenChange}
      onDownload={onDownload}
    />
  )
}
