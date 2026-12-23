import imageCompression from "browser-image-compression"
import { getFileExtension, isImageFile } from "@/lib/files/file-categories"

const CHAT_IMAGE_MAX_WIDTH_OR_HEIGHT = 1600
const CHAT_IMAGE_MAX_SIZE_MB = 1.5
const CHAT_AVIF_QUALITY = 0.68
const CHAT_WEBP_QUALITY = 0.82
const SKIPPED_EXTENSIONS = new Set([".gif", ".svg", ".ico"])

let avifSupportPromise: Promise<boolean> | null = null

async function probeAvifEncoding(): Promise<boolean> {
  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const canvas = new OffscreenCanvas(1, 1)
      const blob = await canvas.convertToBlob({ type: "image/avif" })
      return blob.type === "image/avif"
    }
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    return await new Promise<boolean>((resolve) => {
      canvas.toBlob((blob) => resolve(blob?.type === "image/avif"), "image/avif")
    })
  } catch {
    return false
  }
}

function supportsAvifEncoding(): Promise<boolean> {
  if (!avifSupportPromise) {
    avifSupportPromise = probeAvifEncoding()
  }
  return avifSupportPromise
}

function shouldSkipChatCompression(file: File): boolean {
  const lowerType = file.type.toLowerCase()
  const ext = getFileExtension(file.name)
  if (!isImageFile(file.name, lowerType)) {
    return true
  }
  return (
    SKIPPED_EXTENSIONS.has(ext) ||
    lowerType.includes("gif") ||
    lowerType.includes("svg") ||
    lowerType.includes("icon")
  )
}

function replaceExtension(fileName: string, ext: string): string {
  const lastDot = fileName.lastIndexOf(".")
  if (lastDot <= 0) {
    return `${fileName}${ext}`
  }
  return `${fileName.slice(0, lastDot)}${ext}`
}

function resolveTargetFormat(useAvif: boolean) {
  return useAvif
    ? { type: "image/avif", ext: ".avif", quality: CHAT_AVIF_QUALITY }
    : { type: "image/webp", ext: ".webp", quality: CHAT_WEBP_QUALITY }
}

function isAbortLikeError(err: unknown, signal?: AbortSignal): boolean {
  return Boolean(signal?.aborted) || (err instanceof Error && err.name === "AbortError")
}

export async function compressChatImageForUpload(options: {
  file: File
  signal?: AbortSignal
}): Promise<File> {
  const { file, signal } = options
  if (shouldSkipChatCompression(file)) {
    return file
  }

  const target = resolveTargetFormat(await supportsAvifEncoding())

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: CHAT_IMAGE_MAX_SIZE_MB,
      maxWidthOrHeight: CHAT_IMAGE_MAX_WIDTH_OR_HEIGHT,
      initialQuality: target.quality,
      fileType: target.type,
      useWebWorker: true,
      signal,
    })

    if (signal?.aborted || compressed.type !== target.type || compressed.size >= file.size) {
      return file
    }

    return new File([compressed], replaceExtension(file.name, target.ext), {
      type: target.type,
      lastModified: file.lastModified,
    })
  } catch (err) {
    if (isAbortLikeError(err, signal)) {
      throw err
    }
    return file
  }
}
