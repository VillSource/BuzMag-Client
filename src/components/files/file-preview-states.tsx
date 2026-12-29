import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { DownloadIcon, RefreshCwIcon } from "lucide-react"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { formatApiErrorMessage, type NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export function PreviewCenteredState({
  fullScreen,
  children,
}: Readonly<{
  fullScreen?: boolean
  children: React.ReactNode
}>) {
  if (!fullScreen) {
    return children
  }
  return <div className="flex h-full w-full items-center justify-center p-4">{children}</div>
}

export function UnsupportedPreviewState({
  file,
  isDownloading,
  fullScreen,
  onDownload,
}: Readonly<{
  file: NormalizedFileAsset
  isDownloading?: boolean
  fullScreen?: boolean
  onDownload: (file: NormalizedFileAsset) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <PreviewCenteredState fullScreen={fullScreen}>
      <div className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-xl border bg-muted/30 p-6 text-center">
        <FileTypeIcon fileName={file.originalFileName} category={file.category} size="lg" />
        <div className="min-w-0 max-w-full">
          <p className="text-sm font-medium">
            {_filesExtraT("filesExtra.text.k095163d172", {
              defaultValue: "Browser preview is not available for this file type",
            })}
          </p>
          <p className="mt-1 break-all text-xs text-muted-foreground">
            Download the file to view it locally ({file.contentType}).
          </p>
        </div>
        <Button size="sm" disabled={isDownloading} onClick={() => onDownload(file)}>
          {isDownloading ? <Spinner className="size-4" /> : <DownloadIcon className="size-4" />}
          {_filesExtraT("filesExtra.text.k774025da27", { defaultValue: "Download file" })}
        </Button>
      </div>
    </PreviewCenteredState>
  )
}

export function PreviewUnavailableState({
  error,
  fullScreen,
  onRetry,
}: Readonly<{
  error: unknown
  fullScreen?: boolean
  onRetry: () => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <PreviewCenteredState fullScreen={fullScreen}>
      <Alert variant="destructive" className={fullScreen ? "max-w-md" : undefined}>
        <AlertTitle>
          {_filesExtraT("filesExtra.text.k36d31d4589", { defaultValue: "Preview unavailable" })}
        </AlertTitle>
        <AlertDescription className="mt-2 flex flex-col gap-2">
          <span>
            {formatApiErrorMessage(error, "Unable to fetch an inline preview URL for this file.")}
          </span>
          <div>
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCwIcon className="size-3.5" />
              {_filesExtraT("filesExtra.text.k9f5cd8a2e8", { defaultValue: "Retry" })}
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    </PreviewCenteredState>
  )
}

export function PreviewLoadingState({ fullScreen }: Readonly<{ fullScreen?: boolean }>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const loadingClass = fullScreen
    ? "flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/20"
    : "flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border bg-muted/20"
  return (
    <div className={loadingClass}>
      <Spinner className="size-6" />
      <span className="text-xs text-muted-foreground">
        {_filesExtraT("filesExtra.text.kdcbe4ffa45", { defaultValue: "Preparing preview..." })}
      </span>
    </div>
  )
}
