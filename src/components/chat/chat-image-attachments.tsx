import * as React from "react"
import { DownloadIcon, RefreshCwIcon } from "lucide-react"
import { ImageZoom } from "@/components/kibo-ui/image-zoom"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useChatAttachmentInlineUrl } from "@/hooks/use-chat-attachments"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"

const MIN_IMAGE_ASPECT = 9 / 16
const MAX_IMAGE_ASPECT = 16 / 9
const DEFAULT_IMAGE_ASPECT = 4 / 3

function clampImageAspect(naturalWidth: number, naturalHeight: number): number {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return DEFAULT_IMAGE_ASPECT
  }
  return Math.min(
    MAX_IMAGE_ASPECT,
    Math.max(MIN_IMAGE_ASPECT, naturalWidth / naturalHeight)
  )
}

function getImageGridCellClass(index: number, total: number): string {
  if (total === 2) {
    return "aspect-[4/3]"
  }
  if (total % 2 === 1 && index === 0) {
    return "col-span-2 aspect-[16/9]"
  }
  return "aspect-square"
}

function ImageLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-muted-foreground">
      <span className="max-w-full truncate">Image failed to load</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCwIcon className="size-3" />
        Retry
      </button>
    </div>
  )
}

function ImageDownloadButton({
  fileName,
  isDownloading,
  onClick,
}: {
  fileName: string
  isDownloading: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={isDownloading}
      onClick={onClick}
      aria-label={`Download ${fileName}`}
      className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 disabled:opacity-60"
    >
      {isDownloading ? (
        <Spinner className="size-3.5" />
      ) : (
        <DownloadIcon className="size-3.5" />
      )}
    </button>
  )
}

function ImageAttachmentTile({
  attachment,
  isDownloading,
  gridClassName,
  onDownload,
}: {
  attachment: NormalizedChatAttachment
  isDownloading: boolean
  gridClassName?: string
  onDownload: (att: NormalizedChatAttachment) => void
}) {
  const { url, isLoading } = useChatAttachmentInlineUrl(attachment, true)
  const [loaded, setLoaded] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [retryKey, setRetryKey] = React.useState(0)
  const [aspectRatio, setAspectRatio] = React.useState(DEFAULT_IMAGE_ASPECT)
  const isGridItem = Boolean(gridClassName)
  const containerClass = isGridItem
    ? `group relative size-full min-w-0 overflow-hidden bg-muted/30 ${gridClassName}`
    : "group relative w-72 max-w-full overflow-hidden rounded-2xl border border-border/60 bg-muted/30"

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (!isGridItem) {
      const img = e.currentTarget
      setAspectRatio(clampImageAspect(img.naturalWidth, img.naturalHeight))
    }
    setLoaded(true)
  }

  return (
    <div
      className={containerClass}
      style={isGridItem ? undefined : { aspectRatio }}
    >
      {failed ? (
        <ImageLoadError
          onRetry={() => {
            setFailed(false)
            setLoaded(false)
            setRetryKey((k) => k + 1)
          }}
        />
      ) : (
        <>
          {(isLoading || !loaded || !url) && (
            <Skeleton className="pointer-events-none absolute inset-0 size-full rounded-none" />
          )}
          {url && (
            <ImageZoom
              className="block size-full [&_[data-rmiz]]:size-full [&_[data-rmiz-content]]:size-full"
              zoomMargin={24}
            >
              <img
                key={`${url}-${retryKey}`}
                src={url}
                alt={attachment.originalFileName}
                onLoad={handleLoad}
                onError={() => setFailed(true)}
                className={`block size-full object-cover transition-opacity duration-200 ${
                  loaded ? "opacity-100" : "opacity-0"
                }`}
              />
            </ImageZoom>
          )}
          {loaded && (
            <ImageDownloadButton
              fileName={attachment.originalFileName}
              isDownloading={isDownloading}
              onClick={() => onDownload(attachment)}
            />
          )}
        </>
      )}
    </div>
  )
}

export function ImageAttachmentGrid({
  images,
  downloadingId,
  onDownload,
}: {
  images: NormalizedChatAttachment[]
  downloadingId: string | null
  onDownload: (att: NormalizedChatAttachment) => void
}) {
  if (images.length === 0) {
    return null
  }
  if (images.length === 1) {
    const img = images[0]
    return (
      <ImageAttachmentTile
        attachment={img}
        isDownloading={downloadingId === img.id}
        onDownload={onDownload}
      />
    )
  }

  return (
    <div className="grid w-72 max-w-full grid-cols-2 gap-1 overflow-hidden rounded-2xl border border-border/60 bg-border/40 sm:w-80">
      {images.map((img, index) => (
        <ImageAttachmentTile
          key={img.id}
          attachment={img}
          isDownloading={downloadingId === img.id}
          gridClassName={getImageGridCellClass(index, images.length)}
          onDownload={onDownload}
        />
      ))}
    </div>
  )
}
