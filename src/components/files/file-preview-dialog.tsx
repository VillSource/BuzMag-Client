import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

export interface FilePreviewDialogProps {
  file: NormalizedFileAsset | null
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
}

function PreviewViewport({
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
  const canPreview = isInlinePreviewable(
    file.originalFileName,
    file.contentType
  )
  const isImage = isImageFile(file.originalFileName, file.contentType)

  if (!canPreview) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl border bg-muted/30 p-6 text-center">
        <FileTypeIcon
          fileName={file.originalFileName}
          category={file.category}
          size="lg"
        />
        <div>
          <p className="text-sm font-medium">
            Browser preview is not available for this file type
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Download the file to view it locally ({file.contentType}).
          </p>
        </div>
        <Button size="sm" onClick={() => onDownload(file)}>
          <DownloadIcon className="size-4" />
          Download file
        </Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center gap-2 rounded-xl border bg-muted/20">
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
          {formatApiErrorMessage(
            error,
            "Unable to fetch an inline preview URL for this file."
          )}
        </AlertDescription>
      </Alert>
    )
  }

  if (isImage) {
    return (
      <div className="flex max-h-[65vh] items-center justify-center overflow-hidden rounded-xl border bg-muted/30 p-2">
        <img
          src={previewUrl}
          alt={file.originalFileName}
          className="max-h-[62vh] max-w-full rounded-lg object-contain"
        />
      </div>
    )
  }

  return (
    <div className="h-[65vh] overflow-hidden rounded-xl border bg-muted/20">
      <iframe
        src={previewUrl}
        title={file.originalFileName}
        sandbox="allow-same-origin"
        className="h-full w-full border-0"
      />
    </div>
  )
}

function FilePreviewDialogBody({
  file,
  onDownload,
}: {
  file: NormalizedFileAsset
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
    <>
      <DialogHeader>
        <DialogTitle className="truncate pr-8">
          {file.originalFileName}
        </DialogTitle>
        <DialogDescription>
          {file.ownerType} · {formatFileSize(file.sizeBytes)} ·{" "}
          {file.visibility}
        </DialogDescription>
      </DialogHeader>

      <PreviewViewport
        file={file}
        previewUrl={previewUrl}
        isLoading={needsPresignedUrl && urlQuery.isLoading}
        error={needsPresignedUrl ? urlQuery.error : null}
        onDownload={onDownload}
      />

      <DialogFooter>
        {previewUrl && (
          <Button
            variant="outline"
            render={
              <a href={previewUrl} target="_blank" rel="noopener noreferrer" />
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
      </DialogFooter>
    </>
  )
}

export function FilePreviewDialog({
  file,
  onOpenChange,
  onDownload,
}: FilePreviewDialogProps) {
  return (
    <Dialog open={Boolean(file)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        {file ? (
          <FilePreviewDialogBody file={file} onDownload={onDownload} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
