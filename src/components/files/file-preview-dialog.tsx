import * as React from "react"
import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import { FilePreviewViewport } from "@/components/files/file-preview-viewport"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Spinner } from "@/components/ui/spinner"
import { useFileInlinePreviewUrlQuery } from "@/hooks/use-files-queries"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  formatFileSize,
  isInlinePreviewable,
} from "@/lib/files/file-categories"

export interface FilePreviewDialogProps {
  isMobile?: boolean
  file: NormalizedFileAsset | null
  isDownloading?: boolean
  onOpenChange: (open: boolean) => void
  onDownload: (file: NormalizedFileAsset) => void
  onNavigate?: (direction: "prev" | "next") => void
}

function PreviewActionButtons({
  file,
  previewUrl,
  variant,
  isDownloading,
  onDownload,
}: {
  file: NormalizedFileAsset
  previewUrl: string | null
  variant: "dialog" | "drawer"
  isDownloading?: boolean
  onDownload: (file: NormalizedFileAsset) => void
}) {
  const flexClass = variant === "drawer" ? "flex-1" : undefined
  return (
    <>
      {previewUrl && (
        <Button
          variant="outline"
          className={flexClass}
          render={
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" />
          }
        >
          <ExternalLinkIcon className="size-4" />
          Open in new tab
        </Button>
      )}
      <Button
        disabled={isDownloading}
        onClick={() => onDownload(file)}
        className={flexClass}
      >
        {isDownloading ? (
          <Spinner className="size-4" />
        ) : (
          <DownloadIcon className="size-4" />
        )}
        Download
      </Button>
    </>
  )
}

function FilePreviewBody({
  file,
  variant,
  isDownloading,
  onDownload,
}: {
  file: NormalizedFileAsset
  variant: "dialog" | "drawer"
  isDownloading?: boolean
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
  const subtitle = `${file.ownerType} · ${formatFileSize(file.sizeBytes)} · ${file.visibility}`
  const actions = (
    <PreviewActionButtons
      file={file}
      previewUrl={previewUrl}
      variant={variant}
      isDownloading={isDownloading}
      onDownload={onDownload}
    />
  )

  return (
    <>
      {variant === "drawer" ? (
        <DrawerHeader className="min-w-0 border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle className="truncate">{file.originalFileName}</DrawerTitle>
          <DrawerDescription>{subtitle}</DrawerDescription>
        </DrawerHeader>
      ) : (
        <DialogHeader className="min-w-0">
          <DialogTitle className="truncate pr-8">
            {file.originalFileName}
          </DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>
      )}

      <div
        className={
          variant === "drawer"
            ? "min-h-0 flex-1 overflow-y-auto p-4"
            : "min-w-0"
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
      </div>

      {variant === "drawer" ? (
        <DrawerFooter className="shrink-0 flex-row gap-2 border-t bg-popover pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {actions}
        </DrawerFooter>
      ) : (
        <DialogFooter>{actions}</DialogFooter>
      )}
    </>
  )
}

export function FilePreviewDialog({
  isMobile = false,
  file,
  isDownloading,
  onOpenChange,
  onDownload,
  onNavigate,
}: FilePreviewDialogProps) {
  React.useEffect(() => {
    if (!file || !onNavigate) {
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

  if (isMobile) {
    return (
      <Drawer
        open={Boolean(file)}
        onOpenChange={onOpenChange}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent className="h-[85dvh] [--drawer-content-height:85dvh] data-[swipe-axis=y]:[--drawer-content-max-height:90dvh]">
          {file ? (
            <FilePreviewBody
              file={file}
              variant="drawer"
              isDownloading={isDownloading}
              onDownload={onDownload}
            />
          ) : null}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={Boolean(file)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        {file ? (
          <FilePreviewBody
            file={file}
            variant="dialog"
            isDownloading={isDownloading}
            onDownload={onDownload}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
