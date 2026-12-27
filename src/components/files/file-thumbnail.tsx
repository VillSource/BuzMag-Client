import * as React from "react"
import { cn } from "cn"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Skeleton } from "@/components/ui/skeleton"
import { useElementVisibility } from "@/hooks/use-element-visibility"
import { useFileThumbnail } from "@/hooks/use-file-thumbnail"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { canDisplayFileThumbnail } from "@/lib/files/thumbnail-load-queue"

export interface FileThumbnailProps {
  file: NormalizedFileAsset
  variant: "grid" | "banner"
  isTrashView?: boolean
  className?: string
}

function ThumbnailImg({
  src,
  alt,
  className,
  onLoad,
  onError,
}: Readonly<{
  src: string
  alt: string
  className: string
  onLoad: () => void
  onError: () => void
}>) {
  const imgRef = React.useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth > 0) {
        onLoad()
      }
    },
    [onLoad]
  )

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={onLoad}
      onError={onError}
      className={className}
    />
  )
}

function GridThumbnailFrame({
  children,
  className,
}: Readonly<{
  children: React.ReactNode
  className?: string
}>) {
  return (
    <AspectRatio
      ratio={16 / 10}
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-lg bg-muted/50",
        className
      )}
    >
      {children}
    </AspectRatio>
  )
}

function LazyGridThumbnail({
  file,
  isTrashView,
  className,
}: Readonly<{
  file: NormalizedFileAsset
  isTrashView: boolean
  className?: string
}>) {
  const { ref, isVisible, hasBeenVisible } =
    useElementVisibility<HTMLDivElement>()
  const thumb = useFileThumbnail({
    file,
    variant: "grid",
    isVisible,
    hasBeenVisible,
    isTrashView,
  })
  const fallbackIcon = (
    <FileTypeIcon
      fileName={file.originalFileName}
      category={file.category}
      size="lg"
    />
  )

  return (
    <div ref={ref} className={className}>
      <GridThumbnailFrame>
        {thumb.hasError ? (
          fallbackIcon
        ) : (
          <>
            {!thumb.imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                {thumb.isLoading ? (
                  <Skeleton className="size-full rounded-none" />
                ) : (
                  fallbackIcon
                )}
              </div>
            )}
            {thumb.src && (
              <ThumbnailImg
                src={thumb.src}
                alt={file.originalFileName}
                onLoad={thumb.handleImageLoad}
                onError={thumb.handleImageError}
                className={cn(
                  "h-full w-full object-cover transition-opacity duration-200",
                  thumb.imageLoaded ? "opacity-100" : "opacity-0"
                )}
              />
            )}
          </>
        )}
      </GridThumbnailFrame>
    </div>
  )
}

function LazyBannerThumbnail({
  file,
  isTrashView,
  className,
}: Readonly<{
  file: NormalizedFileAsset
  isTrashView: boolean
  className?: string
}>) {
  const { ref, isVisible, hasBeenVisible } =
    useElementVisibility<HTMLDivElement>()
  const thumb = useFileThumbnail({
    file,
    variant: "banner",
    isVisible,
    hasBeenVisible,
    isTrashView,
  })

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex h-44 items-center justify-center overflow-hidden rounded-xl border bg-muted/40",
        className
      )}
    >
      {thumb.hasError ? (
        <FileTypeIcon
          fileName={file.originalFileName}
          category={file.category}
          size="lg"
        />
      ) : (
        <>
          {!thumb.imageLoaded && (
            <Skeleton className="absolute inset-0 size-full rounded-none" />
          )}
          {thumb.src && (
            <ThumbnailImg
              src={thumb.src}
              alt={file.originalFileName}
              onLoad={thumb.handleImageLoad}
              onError={thumb.handleImageError}
              className={cn(
                "h-full w-full object-contain transition-opacity duration-200",
                thumb.imageLoaded ? "opacity-100" : "opacity-0"
              )}
            />
          )}
        </>
      )}
    </div>
  )
}

export function FileThumbnail({
  file,
  variant,
  isTrashView = false,
  className,
}: Readonly<FileThumbnailProps>) {
  if (!canDisplayFileThumbnail(file, isTrashView)) {
    if (variant === "banner") {
      return null
    }
    return (
      <GridThumbnailFrame className={className}>
        <FileTypeIcon
          fileName={file.originalFileName}
          category={file.category}
          size="lg"
        />
      </GridThumbnailFrame>
    )
  }

  if (variant === "banner") {
    return (
      <LazyBannerThumbnail
        file={file}
        isTrashView={isTrashView}
        className={className}
      />
    )
  }

  return (
    <LazyGridThumbnail
      file={file}
      isTrashView={isTrashView}
      className={className}
    />
  )
}
