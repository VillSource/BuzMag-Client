export interface PresignedPutUploadOptions {
  uploadUrl: string
  file: File
  contentType: string
  headers?: Record<string, string>
  onProgress?: (percent: number) => void
}

export function uploadBlobToPresignedUrl({
  uploadUrl,
  file,
  contentType,
  headers,
  onProgress,
}: PresignedPutUploadOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("PUT", uploadUrl, true)

    const mergedHeaders: Record<string, string> = {
      "Content-Type": contentType,
      ...headers,
    }
    for (const [key, value] of Object.entries(mergedHeaders)) {
      xhr.setRequestHeader(key, value)
    }

    xhr.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable || !onProgress) {
        return
      }
      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100))
      onProgress(percent)
    })

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve()
        return
      }
      reject(
        new Error(`Storage upload failed with HTTP status ${xhr.status}.`)
      )
    })

    xhr.addEventListener("error", () => {
      reject(new Error("Network error while uploading file to storage."))
    })

    xhr.addEventListener("abort", () => {
      reject(new Error("File upload was aborted."))
    })

    xhr.send(file)
  })
}

export function triggerBrowserDownload(url: string, fileName: string): void {
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = fileName
  anchor.rel = "noopener noreferrer"
  anchor.target = "_blank"
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
}
