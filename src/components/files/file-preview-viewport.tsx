import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { DownloadIcon, RefreshCwIcon } from "lucide-react"
import {
  PreviewCenteredState,
  PreviewLoadingState,
  PreviewUnavailableState,
  UnsupportedPreviewState,
} from "@/components/files/file-preview-states"
import { ImageZoom } from "@/components/kibo-ui/image-zoom"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { isImageFile, isInlinePreviewable } from "@/lib/files/file-categories"

function ImagePreviewFrame({
  file,
  previewUrl,
  isDownloading,
  fullScreen,
  onDownload,
}: Readonly<{
  file: NormalizedFileAsset
  previewUrl: string
  isDownloading?: boolean
  fullScreen?: boolean
  onDownload: (file: NormalizedFileAsset) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const [loaded, setLoaded] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [retryKey, setRetryKey] = React.useState(0)

  if (failed) {
    return (
      <PreviewCenteredState fullScreen={fullScreen}>
        <Alert variant="destructive" className={fullScreen ? "max-w-md" : undefined}>
          <AlertTitle>
            {_filesExtraT("filesExtra.text.kde047910e7", { defaultValue: "Image failed to load" })}
          </AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-2">
            <span>
              {_filesExtraT("filesExtra.text.kdf366edb17", {
                defaultValue: "The preview image could not be decoded or the URL expired.",
              })}
            </span>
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
                {_filesExtraT("filesExtra.text.k9f5cd8a2e8", { defaultValue: "Retry" })}
              </Button>
              <Button size="sm" disabled={isDownloading} onClick={() => onDownload(file)}>
                {isDownloading ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <DownloadIcon className="size-3.5" />
                )}
                {_filesExtraT("filesExtra.text.ka479c9c34e", { defaultValue: "Download" })}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </PreviewCenteredState>
    )
  }

  const containerClass = fullScreen
    ? "relative flex h-full w-full items-center justify-center overflow-hidden p-4"
    : "relative flex min-h-64 max-h-[65vh] items-center justify-center overflow-hidden rounded-xl border bg-muted/30 p-2"
  const imgSizeClass = fullScreen ? "max-h-full" : "max-h-[62vh]"

  return (
    <div className={containerClass}>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Spinner className="size-6" />
        </div>
      )}
      <ImageZoom
        className="flex h-full w-full items-center justify-center [&_[data-rmiz]]:flex [&_[data-rmiz]]:h-full [&_[data-rmiz]]:w-full [&_[data-rmiz]]:items-center [&_[data-rmiz]]:justify-center [&_[data-rmiz-content]]:flex [&_[data-rmiz-content]]:h-full [&_[data-rmiz-content]]:w-full [&_[data-rmiz-content]]:items-center [&_[data-rmiz-content]]:justify-center"
        zoomMargin={24}
      >
        <img
          key={`${previewUrl}-${retryKey}`}
          src={previewUrl}
          alt={file.originalFileName}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`${imgSizeClass} max-w-full rounded-lg object-contain transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      </ImageZoom>
    </div>
  )
}

const LazyPdfPreviewViewer = React.lazy(() => import("@/components/files/pdf-preview-viewer"))

function PdfPreviewFrame({
  previewUrl,
  fullScreen,
}: Readonly<{
  previewUrl: string
  fullScreen?: boolean
}>) {
  return (
    <React.Suspense fallback={<PreviewLoadingState fullScreen={fullScreen} />}>
      <LazyPdfPreviewViewer previewUrl={previewUrl} fullScreen={fullScreen} />
    </React.Suspense>
  )
}

export function FilePreviewViewport({
  file,
  previewUrl,
  isLoading,
  isDownloading,
  error,
  fullScreen = false,
  onRetry,
  onDownload,
}: Readonly<{
  file: NormalizedFileAsset
  previewUrl: string | null
  isLoading: boolean
  isDownloading?: boolean
  error: unknown
  fullScreen?: boolean
  onRetry: () => void
  onDownload: (file: NormalizedFileAsset) => void
}>) {
  if (!isInlinePreviewable(file.originalFileName, file.contentType)) {
    return (
      <UnsupportedPreviewState
        file={file}
        isDownloading={isDownloading}
        fullScreen={fullScreen}
        onDownload={onDownload}
      />
    )
  }

  if (isLoading) {
    return <PreviewLoadingState fullScreen={fullScreen} />
  }

  if (error || !previewUrl) {
    return <PreviewUnavailableState error={error} fullScreen={fullScreen} onRetry={onRetry} />
  }

  if (isImageFile(file.originalFileName, file.contentType)) {
    return (
      <ImagePreviewFrame
        key={file.id}
        file={file}
        previewUrl={previewUrl}
        isDownloading={isDownloading}
        fullScreen={fullScreen}
        onDownload={onDownload}
      />
    )
  }

  return <PdfPreviewFrame key={file.id} previewUrl={previewUrl} fullScreen={fullScreen} />
}
