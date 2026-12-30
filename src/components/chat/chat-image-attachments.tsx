import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { DownloadIcon, RefreshCwIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useChatAttachmentInlineUrl } from "@/hooks/use-chat-attachments"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"
import {
  downscaleThumbnailFromUrl,
  getCachedDownscaledThumbnail,
  getThumbnailMaxDimension,
} from "@/lib/files/thumbnail-downscaler"

const MIN_IMAGE_ASPECT = 9 / 16
const MAX_IMAGE_ASPECT = 16 / 9
const DEFAULT_IMAGE_ASPECT = 4 / 3

function clampImageAspect(naturalWidth: number, naturalHeight: number): number {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return DEFAULT_IMAGE_ASPECT
  }
  return Math.min(MAX_IMAGE_ASPECT, Math.max(MIN_IMAGE_ASPECT, naturalWidth / naturalHeight))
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

function ImageLoadError({ onRetry }: Readonly<{ onRetry: () => void }>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-muted-foreground">
      <span className="max-w-full truncate">
        {chatExtraT("chatExtra.text.image_failed_to_load", {
          defaultValue: "Image failed to load",
        })}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCwIcon className="size-3" />
        {chatExtraT("chatExtra.text.retry", { defaultValue: "Retry" })}
      </button>
    </div>
  )
}

function ImageDownloadButton({
  fileName,
  isDownloading,
  onClick,
}: Readonly<{
  fileName: string
  isDownloading: boolean
  onClick: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <button
      type="button"
      disabled={isDownloading}
      onClick={onClick}
      aria-label={chatExtraT("chatExtra.text.downloadNamed", { name: fileName })}
      className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 disabled:opacity-60"
    >
      {isDownloading ? <Spinner className="size-3.5" /> : <DownloadIcon className="size-3.5" />}
    </button>
  )
}

function useDownscaledChatImageUrl(options: {
  attachment: NormalizedChatAttachment
  sourceUrl: string | null | undefined
  isGridItem: boolean
  retryKey: number
}): string | null {
  const { attachment, sourceUrl, isGridItem, retryKey } = options
  const fileId = attachment.fileAssetId ?? attachment.id
  const maxDimension = getThumbnailMaxDimension(isGridItem ? "grid" : "banner")
  const cached = getCachedDownscaledThumbnail({ fileId, maxDimension })
  const [resolved, setResolved] = React.useState<{
    key: string
    src: string
  } | null>(null)
  const currentKey = `${fileId}:${sourceUrl ?? ""}:${maxDimension}:${retryKey}`

  React.useEffect(() => {
    if (!sourceUrl || cached) {
      return
    }
    const controller = new AbortController()
    void downscaleThumbnailFromUrl({
      fileId,
      sourceUrl,
      maxDimension,
      contentType: attachment.contentType,
      fileName: attachment.originalFileName,
      signal: controller.signal,
    }).then((result) => {
      if (!controller.signal.aborted) {
        setResolved({ key: currentKey, src: result.src })
      }
    })
    return () => controller.abort()
  }, [
    attachment.contentType,
    attachment.originalFileName,
    cached,
    currentKey,
    fileId,
    maxDimension,
    sourceUrl,
  ])

  if (cached) {
    return cached
  }
  if (resolved?.key === currentKey) {
    return resolved.src
  }
  return sourceUrl ?? null
}

function ImageAttachmentTile({
  attachment,
  isDownloading,
  gridClassName,
  onPreview,
  onDownload,
}: Readonly<{
  attachment: NormalizedChatAttachment
  isDownloading: boolean
  gridClassName?: string
  onPreview: (att: NormalizedChatAttachment) => void
  onDownload: (att: NormalizedChatAttachment) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const { url, isLoading } = useChatAttachmentInlineUrl(attachment, true)
  const [loaded, setLoaded] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [retryKey, setRetryKey] = React.useState(0)
  const [aspectRatio, setAspectRatio] = React.useState(DEFAULT_IMAGE_ASPECT)
  const isGridItem = Boolean(gridClassName)
  const displayUrl = useDownscaledChatImageUrl({
    attachment,
    sourceUrl: url,
    isGridItem,
    retryKey,
  })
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
    <div className={containerClass} style={isGridItem ? undefined : { aspectRatio }}>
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
          {(isLoading || !loaded || !displayUrl) && (
            <Skeleton className="pointer-events-none absolute inset-0 size-full rounded-none" />
          )}
          {displayUrl && (
            <button
              type="button"
              onClick={() => onPreview(attachment)}
              aria-label={chatExtraT("chatExtra.text.previewNamed", {
                name: attachment.originalFileName,
              })}
              className="block size-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <img
                key={`${displayUrl}-${retryKey}`}
                src={displayUrl}
                alt={attachment.originalFileName}
                loading="lazy"
                decoding="async"
                onLoad={handleLoad}
                onError={() => setFailed(true)}
                className={`block size-full object-cover transition-opacity duration-200 ${
                  loaded ? "opacity-100" : "opacity-0"
                }`}
              />
            </button>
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
  onPreview,
  onDownload,
}: Readonly<{
  images: NormalizedChatAttachment[]
  downloadingId: string | null
  onPreview: (att: NormalizedChatAttachment) => void
  onDownload: (att: NormalizedChatAttachment) => void
}>) {
  if (images.length === 0) {
    return null
  }
  if (images.length === 1) {
    const img = images[0]
    return (
      <ImageAttachmentTile
        attachment={img}
        isDownloading={downloadingId === img.id}
        onPreview={onPreview}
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
          onPreview={onPreview}
          onDownload={onDownload}
        />
      ))}
    </div>
  )
}
