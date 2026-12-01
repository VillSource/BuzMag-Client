import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { finalizeFileUpload } from "@/api/generated/clients/files/finalizeFileUpload"
import { getFileDownloadUrl } from "@/api/generated/clients/files/getFileDownloadUrl"
import { requestFileUploadUrl } from "@/api/generated/clients/files/requestFileUploadUrl"
import { listMyFilesQueryKey } from "@/api/generated/hooks/files/useListMyFiles"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { toast } from "@/components/ui/toast"
import { CHAT_CHANNEL_OWNER_TYPE } from "@/hooks/use-chat-attachment-download"
import type { PendingChatAttachment } from "@/lib/chat/chat-types"
import {
  formatApiErrorMessage,
  normalizeFileAsset,
  parseDownloadUrlResponse,
  parseUploadUrlResponse,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import {
  inferContentType,
  validateFileForUpload,
} from "@/lib/files/file-categories"
import { uploadBlobToPresignedUrl } from "@/lib/files/file-upload-transport"

export {
  CHAT_CHANNEL_OWNER_TYPE,
  toPreviewableFileAsset,
  useChatAttachmentInlineUrl,
  useDownloadChatAttachmentMutation,
} from "@/hooks/use-chat-attachment-download"

async function resolveUploadedAttachmentUrl(
  fileId: string,
  publicUrl: string | null
): Promise<string> {
  if (publicUrl) {
    return publicUrl
  }
  try {
    const raw = await getFileDownloadUrl({
      path: { id: fileId },
      query: { inline: true },
      throwOnError: true,
    }).unwrap()
    const signed = parseDownloadUrlResponse(raw)
    if (signed) {
      return signed
    }
  } catch {
    // Fallback to canonical download endpoint path when presigning is deferred.
  }
  return `/api/v1/files/${fileId}/download-url`
}

function toUploadedAttachmentInput(options: {
  fileId: string
  url: string
  fallbackContentType: string
  file: File
  asset: NormalizedFileAsset | null
}): SendMessageAttachmentInput {
  const { fileId, url, fallbackContentType, file, asset } = options
  return {
    fileAssetId: fileId,
    url,
    contentType: asset?.contentType ?? fallbackContentType,
    fileName: asset?.originalFileName ?? file.name,
    sizeBytes: asset?.sizeBytes ?? file.size,
  }
}

async function uploadSingleChatFile(options: {
  channelId: string
  file: File
  onProgress: (progress: number) => void
}): Promise<{ input: SendMessageAttachmentInput; asset: NormalizedFileAsset | null }> {
  const { channelId, file, onProgress } = options
  const check = validateFileForUpload(file)
  if (!check.valid || !check.category) {
    throw new Error(check.error ?? "Unsupported file.")
  }

  const contentType = inferContentType(file)
  const rawMint = await requestFileUploadUrl({
    body: {
      ownerType: CHAT_CHANNEL_OWNER_TYPE,
      ownerId: channelId,
      fileName: file.name,
      contentType,
      sizeBytes: file.size,
      visibility: "Private",
      category: check.category,
    },
    throwOnError: true,
  }).unwrap()

  const { fileId, uploadUrl, headers } = parseUploadUrlResponse(rawMint)
  await uploadBlobToPresignedUrl({
    uploadUrl,
    file,
    contentType,
    headers,
    onProgress,
  })

  const rawFinal = await finalizeFileUpload({
    path: { id: fileId },
    throwOnError: true,
  }).unwrap()
  const asset = normalizeFileAsset(rawFinal)
  const url = await resolveUploadedAttachmentUrl(fileId, asset?.publicUrl ?? null)

  return {
    asset,
    input: toUploadedAttachmentInput({
      fileId,
      url,
      fallbackContentType: contentType,
      file,
      asset,
    }),
  }
}

function patchQueueItem(
  item: PendingChatAttachment,
  localId: string,
  patch: Partial<PendingChatAttachment>
): PendingChatAttachment {
  return item.localId === localId ? { ...item, ...patch } : item
}

export function useChatComposerAttachments(channelId: string) {
  const queryClient = useQueryClient()
  const [scopedQueue, setScopedQueue] = React.useState<{
    channelId: string
    items: PendingChatAttachment[]
  }>({ channelId, items: [] })

  const items = React.useMemo(
    () => (scopedQueue.channelId === channelId ? scopedQueue.items : []),
    [channelId, scopedQueue]
  )

  const updateItem = React.useCallback(
    (targetChannelId: string, localId: string, patch: Partial<PendingChatAttachment>) => {
      setScopedQueue((prev) =>
        prev.channelId !== targetChannelId
          ? prev
          : {
              channelId: targetChannelId,
              items: prev.items.map((item) => patchQueueItem(item, localId, patch)),
            }
      )
    },
    []
  )

  const addFiles = React.useCallback(
    (fileList: FileList | File[]) => {
      if (!channelId) {
        return
      }
      const entries: PendingChatAttachment[] = Array.from(fileList).map((file, idx) => ({
        localId: `${file.name}-${Date.now()}-${idx}`,
        file,
        status: "uploading",
        progress: 0,
      }))
      setScopedQueue((prev) => ({
        channelId,
        items: prev.channelId === channelId ? [...prev.items, ...entries] : entries,
      }))

      for (const entry of entries) {
        void uploadSingleChatFile({
          channelId,
          file: entry.file,
          onProgress: (progress) => updateItem(channelId, entry.localId, { progress }),
        })
          .then(({ input, asset }) => {
            updateItem(channelId, entry.localId, {
              status: "done",
              progress: 100,
              uploadedInput: input,
              asset: asset ?? undefined,
              error: undefined,
            })
            void queryClient.invalidateQueries({ queryKey: listMyFilesQueryKey() })
          })
          .catch((err: unknown) => {
            const error = formatApiErrorMessage(err, "Upload failed.")
            updateItem(channelId, entry.localId, { status: "error", error })
            toast.add({
              type: "error",
              title: `Failed to upload ${entry.file.name}`,
              description: error,
            })
          })
      }
    },
    [channelId, queryClient, updateItem]
  )

  const removeAttachment = React.useCallback(
    (localId: string) => {
      setScopedQueue((prev) =>
        prev.channelId !== channelId
          ? prev
          : { channelId, items: prev.items.filter((i) => i.localId !== localId) }
      )
    },
    [channelId]
  )

  const clearAttachments = React.useCallback(() => {
    setScopedQueue({ channelId, items: [] })
  }, [channelId])

  const readyAttachments = React.useMemo(
    () =>
      items
        .map((item) => item.uploadedInput)
        .filter((input): input is SendMessageAttachmentInput => Boolean(input)),
    [items]
  )

  return {
    items,
    readyAttachments,
    isUploading: items.some((item) => item.status === "uploading"),
    addFiles,
    removeAttachment,
    clearAttachments,
  }
}
