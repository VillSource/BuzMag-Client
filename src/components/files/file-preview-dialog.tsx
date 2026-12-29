import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  XIcon,
} from "lucide-react"
import { FilePreviewViewport } from "@/components/files/file-preview-viewport"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { useFileInlinePreviewUrlQuery } from "@/hooks/use-files-queries"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize, getFileExtension, isInlinePreviewable } from "@/lib/files/file-categories"

export interface FilePreviewDialogProps {
  file: NormalizedFileAsset | null
  subtitle?: string
  isDownloading?: boolean
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
  onNavigate?: (direction: "prev" | "next") => void
}

function isPdfAsset(file: NormalizedFileAsset): boolean {
  return (
    file.contentType.toLowerCase() === "application/pdf" ||
    getFileExtension(file.originalFileName) === ".pdf"
  )
}

function PreviewHeaderActions({
  file,
  previewUrl,
  isDownloading,
  onDownload,
}: Readonly<{
  file: NormalizedFileAsset
  previewUrl: string | null
  isDownloading?: boolean
  onDownload: (file: NormalizedFileAsset) => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {previewUrl && (
        <Button
          variant="outline"
          size="sm"
          aria-label={_filesExtraT("filesExtra.text.k71bf47a728", {
            defaultValue: "Open in new tab",
          })}
          render={<a href={previewUrl} target="_blank" rel="noopener noreferrer" />}
        >
          <ExternalLinkIcon className="size-4" />
          <span className="hidden sm:inline">
            {_filesExtraT("filesExtra.text.k71bf47a728", { defaultValue: "Open in new tab" })}
          </span>
        </Button>
      )}
      <Button
        size="sm"
        disabled={isDownloading}
        aria-label={_filesExtraT("filesExtra.text.ka479c9c34e", { defaultValue: "Download" })}
        onClick={() => onDownload(file)}
      >
        {isDownloading ? <Spinner className="size-4" /> : <DownloadIcon className="size-4" />}
        <span className="hidden sm:inline">
          {_filesExtraT("filesExtra.text.ka479c9c34e", { defaultValue: "Download" })}
        </span>
      </Button>
      <DialogClose
        render={
          <Button
            variant="secondary"
            size="icon"
            className="size-8 rounded-full sm:size-9"
            aria-label={_filesExtraT("filesExtra.text.kbaa5503537", {
              defaultValue: "Close preview",
            })}
          />
        }
      >
        <XIcon className="size-4" />
      </DialogClose>
    </div>
  )
}

function OpenFilePreviewBody({
  file,
  subtitle,
  isDownloading,
  onDownload,
  onNavigate,
}: Readonly<{
  file: NormalizedFileAsset
  subtitle?: string
  isDownloading?: boolean
  onDownload: (file: NormalizedFileAsset) => void
  onNavigate?: (direction: "prev" | "next") => void
}>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const canPreview = isInlinePreviewable(file.originalFileName, file.contentType)
  const needsPresignedUrl = canPreview && !file.publicUrl
  const urlQuery = useFileInlinePreviewUrlQuery({
    fileId: file.id,
    enabled: needsPresignedUrl,
  })
  const previewUrl = file.publicUrl ?? urlQuery.data ?? null
  const displaySubtitle =
    subtitle ?? `${file.ownerType} · ${formatFileSize(file.sizeBytes)} · ${file.visibility}`
  const showFileNav = Boolean(onNavigate) && !isPdfAsset(file)

  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b bg-background/80 px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-5 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <FileTypeIcon fileName={file.originalFileName} category={file.category} size="sm" />
          <div className="min-w-0">
            <DialogTitle className="truncate text-sm font-medium sm:text-base">
              {file.originalFileName}
            </DialogTitle>
            <DialogDescription className="truncate text-xs text-muted-foreground">
              {displaySubtitle}
            </DialogDescription>
          </div>
        </div>
        <PreviewHeaderActions
          file={file}
          previewUrl={previewUrl}
          isDownloading={isDownloading}
          onDownload={onDownload}
        />
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <FilePreviewViewport
          file={file}
          previewUrl={previewUrl}
          isLoading={needsPresignedUrl && urlQuery.isLoading}
          isDownloading={isDownloading}
          error={needsPresignedUrl ? urlQuery.error : null}
          fullScreen
          onRetry={() => void urlQuery.refetch()}
          onDownload={onDownload}
        />
        {showFileNav && onNavigate && (
          <>
            <Button
              variant="secondary"
              size="icon"
              aria-label={_filesExtraT("filesExtra.text.kaf212ed0f7", {
                defaultValue: "Previous file",
              })}
              onClick={() => onNavigate("prev")}
              className="absolute top-1/2 left-3 z-10 hidden -translate-y-1/2 rounded-full bg-background/80 shadow-md backdrop-blur-md sm:inline-flex"
            >
              <ChevronLeftIcon className="size-5" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label={_filesExtraT("filesExtra.text.k4b222166ab", {
                defaultValue: "Next file",
              })}
              onClick={() => onNavigate("next")}
              className="absolute top-1/2 right-3 z-10 hidden -translate-y-1/2 rounded-full bg-background/80 shadow-md backdrop-blur-md sm:inline-flex"
            >
              <ChevronRightIcon className="size-5" />
            </Button>
          </>
        )}
      </div>
    </>
  )
}

export function FilePreviewDialog({
  file,
  subtitle,
  isDownloading,
  onOpenChange,
  onDownload,
  onNavigate,
}: Readonly<FilePreviewDialogProps>) {
  React.useEffect(() => {
    if (!file || !onNavigate || isPdfAsset(file)) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        onNavigate("prev")
      } else if (event.key === "ArrowRight") {
        event.preventDefault()
        onNavigate("next")
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [file, onNavigate])

  return (
    <Dialog open={Boolean(file)} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-dvh w-dvw max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-background/95 p-0 ring-0 backdrop-blur-md data-open:zoom-in-100 data-closed:zoom-out-100 sm:max-w-none"
      >
        {file ? (
          <OpenFilePreviewBody
            file={file}
            subtitle={subtitle}
            isDownloading={isDownloading}
            onDownload={onDownload}
            onNavigate={onNavigate}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
