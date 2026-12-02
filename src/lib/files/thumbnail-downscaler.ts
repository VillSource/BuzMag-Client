const MAX_THUMBNAIL_CACHE_ENTRIES = 150
const GRID_THUMBNAIL_MAX_PX = 480
const BANNER_THUMBNAIL_MAX_PX = 960
const THUMBNAIL_QUALITY = 0.82

export interface DownscaledThumbnailResult {
  src: string
  isDownscaled: boolean
}

const thumbnailCache = new Map<string, string>()

function getCachedThumbnailUrl(cacheKey: string): string | null {
  const cached = thumbnailCache.get(cacheKey)
  if (!cached) {
    return null
  }
  thumbnailCache.delete(cacheKey)
  thumbnailCache.set(cacheKey, cached)
  return cached
}

function setCachedThumbnailUrl(cacheKey: string, objectUrl: string): void {
  const existing = thumbnailCache.get(cacheKey)
  if (existing) {
    thumbnailCache.delete(cacheKey)
    if (existing !== objectUrl) {
      URL.revokeObjectURL(existing)
    }
  }
  thumbnailCache.set(cacheKey, objectUrl)

  while (thumbnailCache.size > MAX_THUMBNAIL_CACHE_ENTRIES) {
    const oldestKey = thumbnailCache.keys().next().value
    if (!oldestKey) {
      break
    }
    const oldestUrl = thumbnailCache.get(oldestKey)
    thumbnailCache.delete(oldestKey)
    if (oldestUrl) {
      URL.revokeObjectURL(oldestUrl)
    }
  }
}

export function buildThumbnailCacheKey(options: {
  fileId: string
  maxDimension: number
}): string {
  return `${options.fileId}:${options.maxDimension}`
}

export function getCachedDownscaledThumbnail(options: {
  fileId: string
  maxDimension: number
}): string | null {
  return getCachedThumbnailUrl(buildThumbnailCacheKey(options))
}

export function getThumbnailMaxDimension(variant: "grid" | "banner"): number {
  return variant === "banner" ? BANNER_THUMBNAIL_MAX_PX : GRID_THUMBNAIL_MAX_PX
}

export function shouldSkipDownscale(contentType: string, fileName: string): boolean {
  const lowerType = contentType.toLowerCase()
  const lowerName = fileName.toLowerCase()
  return (
    lowerType.includes("svg") ||
    lowerType.includes("gif") ||
    lowerName.endsWith(".svg") ||
    lowerName.endsWith(".gif")
  )
}

function computeTargetDimensions(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  const largest = Math.max(width, height)
  if (largest <= maxDimension || largest <= 0) {
    return { width, height }
  }
  const scale = maxDimension / largest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

async function encodeCanvasToBlob(
  bitmap: ImageBitmap,
  width: number,
  height: number
): Promise<Blob | null> {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      return null
    }
    ctx.drawImage(bitmap, 0, 0, width, height)
    return canvas.convertToBlob({ type: "image/webp", quality: THUMBNAIL_QUALITY })
  }

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) {
    return null
  }
  ctx.drawImage(bitmap, 0, 0, width, height)

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/webp", THUMBNAIL_QUALITY)
  })
}

async function createResizedObjectUrl(
  sourceBlob: Blob,
  maxDimension: number
): Promise<string | null> {
  if (typeof createImageBitmap !== "function") {
    return null
  }
  const bitmap = await createImageBitmap(sourceBlob)
  try {
    const target = computeTargetDimensions(
      bitmap.width,
      bitmap.height,
      maxDimension
    )
    if (target.width === bitmap.width && target.height === bitmap.height) {
      return URL.createObjectURL(sourceBlob)
    }
    const encoded = await encodeCanvasToBlob(bitmap, target.width, target.height)
    return encoded ? URL.createObjectURL(encoded) : null
  } finally {
    bitmap.close()
  }
}

export async function downscaleThumbnailFromUrl(options: {
  fileId: string
  sourceUrl: string
  maxDimension: number
  contentType: string
  fileName: string
  signal?: AbortSignal
}): Promise<DownscaledThumbnailResult> {
  const { fileId, sourceUrl, maxDimension, contentType, fileName, signal } =
    options

  if (shouldSkipDownscale(contentType, fileName)) {
    return { src: sourceUrl, isDownscaled: false }
  }

  const cacheKey = buildThumbnailCacheKey({ fileId, maxDimension })
  const cached = getCachedThumbnailUrl(cacheKey)
  if (cached) {
    return { src: cached, isDownscaled: true }
  }

  try {
    const response = await fetch(sourceUrl, { mode: "cors", signal })
    if (!response.ok || signal?.aborted) {
      return { src: sourceUrl, isDownscaled: false }
    }
    const sourceBlob = await response.blob()
    if (signal?.aborted) {
      return { src: sourceUrl, isDownscaled: false }
    }
    const objectUrl = await createResizedObjectUrl(sourceBlob, maxDimension)
    if (!objectUrl) {
      return { src: sourceUrl, isDownscaled: false }
    }
    setCachedThumbnailUrl(cacheKey, objectUrl)
    return { src: objectUrl, isDownscaled: true }
  } catch {
    return { src: sourceUrl, isDownscaled: false }
  }
}
