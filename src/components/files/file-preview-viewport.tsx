import * as React from "react"
import { DownloadIcon, RefreshCwIcon } from "lucide-react"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  formatApiErrorMessage,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import { isImageFile, isInlinePreviewable } from "@/lib/files/file-categories"

function ImagePreviewFrame({
  file,
  previewUrl,
  isDownloading,
  onDownload,
}: {
  file: NormalizedFileAsset
  previewUrl: string
  isDownloading?: boolean
  onDownload: (file: NormalizedFileAsset) => void
}) {
  const [loaded, setLoaded] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [retryKey, setRetryKey] = React.useState(0)

  if (failed) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Image failed to load</AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>The preview image could not be decoded or the URL expired.</span>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setFailed(false)
                setLoaded(false)
                setRetryKey((k) => k + 1)
              }}
            >
              <RefreshCwIcon className="size-3.5" />
              Retry
            </Button>
            <Button
              size="sm"
              disabled={isDownloading}
              onClick={() => onDownload(file)}
            >
              {isDownloading ? (
                <Spinner className="size-3.5" />
              ) : (
                <DownloadIcon className="size-3.5" />
              )}
              Download
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="relative flex min-h-64 max-h-[65vh] items-center justify-center overflow-hidden rounded-xl border bg-muted/30 p-2">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Spinner className="size-6" />
        </div>
      )}
      <img
        key={`${previewUrl}-${retryKey}`}
        src={previewUrl}
        alt={file.originalFileName}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={
          loaded
            ? "max-h-[62vh] max-w-full rounded-lg object-contain transition-opacity duration-200 opacity-100"
            : "max-h-[62vh] max-w-full rounded-lg object-contain opacity-0"
        }
      />
    </div>
  )
}

function PdfPreviewFrame({
  previewUrl,
  title,
}: {
  previewUrl: string
  title: string
}) {
  const [loaded, setLoaded] = React.useState(false)

  return (
    <div className="relative h-[60vh] overflow-hidden rounded-xl border bg-muted/20">
      {!loaded && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <Spinner className="size-6" />
          <span className="text-xs text-muted-foreground">Loading PDF...</span>
        </div>
      )}
      <iframe
        src={previewUrl}
        title={title}
        sandbox="allow-same-origin"
        onLoad={() => setLoaded(true)}
        className="h-full w-full border-0"
      />
    </div>
  )
}

function UnsupportedPreviewState({
  file,
  isDownloading,
  onDownload,
}: {
  file: NormalizedFileAsset
  isDownloading?: boolean
  onDownload: (file: NormalizedFileAsset) => void
}) {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl border bg-muted/30 p-6 text-center">
      <FileTypeIcon
        fileName={file.originalFileName}
        category={file.category}
        size="lg"
      />
      <div className="min-w-0 max-w-full">
        <p className="text-sm font-medium">
          Browser preview is not available for this file type
        </p>
        <p className="mt-1 break-all text-xs text-muted-foreground">
          Download the file to view it locally ({file.contentType}).
        </p>
      </div>
      <Button
        size="sm"
        disabled={isDownloading}
        onClick={() => onDownload(file)}
      >
        {isDownloading ? (
          <Spinner className="size-4" />
        ) : (
          <DownloadIcon className="size-4" />
        )}
        Download file
      </Button>
    </div>
  )
}

export function FilePreviewViewport({
  file,
  previewUrl,
  isLoading,
  isDownloading,
  error,
  onRetry,
  onDownload,
}: {
  file: NormalizedFileAsset
  previewUrl: string | null
  isLoading: boolean
  isDownloading?: boolean
  error: unknown
  onRetry: () => void
  onDownload: (file: NormalizedFileAsset) => void
}) {
  if (!isInlinePreviewable(file.originalFileName, file.contentType)) {
    return (
      <UnsupportedPreviewState
        file={file}
        isDownloading={isDownloading}
        onDownload={onDownload}
      />
    )
  }

  if (isLoading) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border bg-muted/20">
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
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            {formatApiErrorMessage(
              error,
              "Unable to fetch an inline preview URL for this file."
            )}
          </span>
          <div>
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCwIcon className="size-3.5" />
              Retry
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    )
  }

  if (isImageFile(file.originalFileName, file.contentType)) {
    return (
      <ImagePreviewFrame
        key={file.id}
        file={file}
        previewUrl={previewUrl}
        isDownloading={isDownloading}
        onDownload={onDownload}
      />
    )
  }

  return (
    <PdfPreviewFrame
      key={file.id}
      previewUrl={previewUrl}
      title={file.originalFileName}
    />
  )
}
