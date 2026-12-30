import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { finalizeFileUpload } from "@/api/generated/clients/files/finalizeFileUpload"
import { getFileDownloadUrl } from "@/api/generated/clients/files/getFileDownloadUrl"
import { requestFileUploadUrl } from "@/api/generated/clients/files/requestFileUploadUrl"
import { getFileMetadataQueryKey } from "@/api/generated/hooks/files/useGetFileMetadata"
import { listMyFilesQueryKey } from "@/api/generated/hooks/files/useListMyFiles"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { toast } from "@/components/ui/toast"
import {
  CHAT_CHANNEL_OWNER_TYPE,
  mergeFileAssetMetadata,
} from "@/hooks/use-chat-attachment-download"
import { compressChatImageForUpload } from "@/lib/chat/chat-image-compression"
import type { PendingChatAttachment } from "@/lib/chat/chat-types"
import {
  formatApiErrorMessage,
  normalizeFileAsset,
  parseDownloadUrlResponse,
  parseUploadUrlResponse,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import { inferContentType, validateFileForUpload } from "@/lib/files/file-categories"
import { isAbortError, uploadBlobToPresignedUrl } from "@/lib/files/file-upload-transport"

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
  if (publicUrl) return publicUrl
  try {
    const raw = await getFileDownloadUrl({
      path: { id: fileId },
      query: { inline: true },
      throwOnError: true,
    }).unwrap()
    const signed = parseDownloadUrlResponse(raw)
    if (signed) return signed
  } catch {
    // Fallback to canonical download endpoint path when presigning is deferred.
  }
  return `/api/v1/files/${fileId}/download-url`
}

function buildUploadedInput(
  fileId: string,
  url: string,
  file: File,
  asset: NormalizedFileAsset | null
): SendMessageAttachmentInput {
  const meta = mergeFileAssetMetadata(
    { fileName: file.name, contentType: inferContentType(file), sizeBytes: file.size },
    asset
  )
  return { fileAssetId: fileId, url, ...meta }
}

async function uploadSingleChatFile(options: {
  channelId: string
  file: File
  signal: AbortSignal
  queryClient: ReturnType<typeof useQueryClient>
  onProgress: (progress: number) => void
}) {
  const { channelId, file, signal, queryClient, onProgress } = options
  const check = validateFileForUpload(file)
  if (!check.valid || !check.category) {
    throw new Error(check.error ?? i18n.t("filesExtra.dynamic.unsupportedFile"))
  }
  const uploadFile = await compressChatImageForUpload({ file, signal })
  const contentType = inferContentType(uploadFile)
  const rawMint = await requestFileUploadUrl({
    body: {
      ownerType: CHAT_CHANNEL_OWNER_TYPE,
      ownerId: channelId,
      fileName: uploadFile.name,
      contentType,
      sizeBytes: uploadFile.size,
      visibility: "Private",
      category: check.category,
    },
    signal,
    throwOnError: true,
  }).unwrap()
  const { fileId, uploadUrl, headers } = parseUploadUrlResponse(rawMint)
  await uploadBlobToPresignedUrl({
    uploadUrl,
    file: uploadFile,
    contentType,
    headers,
    signal,
    onProgress,
  })
  const rawFinal = await finalizeFileUpload({
    path: { id: fileId },
    signal,
    throwOnError: true,
  }).unwrap()
  queryClient.setQueryData(getFileMetadataQueryKey({ path: { id: fileId } }), rawFinal)
  const asset = normalizeFileAsset(rawFinal)
  const url = await resolveUploadedAttachmentUrl(fileId, asset?.publicUrl ?? null)
  return { asset, input: buildUploadedInput(fileId, url, uploadFile, asset) }
}

function patchQueueItem(
  item: PendingChatAttachment,
  localId: string,
  patch: Partial<PendingChatAttachment>
): PendingChatAttachment {
  return item.localId === localId ? { ...item, ...patch } : item
}

function launchChatAttachmentUpload(options: {
  channelId: string
  entry: PendingChatAttachment
  controllersRef: React.RefObject<Map<string, AbortController>>
  queryClient: ReturnType<typeof useQueryClient>
  updateItem: (
    targetChannelId: string,
    localId: string,
    patch: Partial<PendingChatAttachment>
  ) => void
}) {
  const { channelId, entry, controllersRef, queryClient, updateItem } = options
  const controller = new AbortController()
  controllersRef.current.set(entry.localId, controller)
  void uploadSingleChatFile({
    channelId,
    file: entry.file,
    signal: controller.signal,
    queryClient,
    onProgress: (progress) => updateItem(channelId, entry.localId, { progress }),
  })
    .then(({ input, asset }) => {
      controllersRef.current.delete(entry.localId)
      if (controller.signal.aborted) {
        return
      }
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
      controllersRef.current.delete(entry.localId)
      if (isAbortError(err) || controller.signal.aborted) {
        return
      }
      const error = formatApiErrorMessage(err, i18n.t("filesExtra.dynamic.uploadError"))
      updateItem(channelId, entry.localId, { status: "error", error })
      toast.add({
        type: "error",
        title: i18n.t("filesExtra.dynamic.uploadNamedFailed", { name: entry.file.name }),
        description: error,
      })
    })
}

export function useChatComposerAttachments(channelId: string) {
  const queryClient = useQueryClient()
  const [scopedQueue, setScopedQueue] = React.useState<{
    channelId: string
    items: PendingChatAttachment[]
  }>({ channelId, items: [] })
  const controllersRef = React.useRef<Map<string, AbortController>>(new Map())

  const abortAllUploads = React.useCallback(() => {
    for (const controller of controllersRef.current.values()) {
      controller.abort()
    }
    controllersRef.current.clear()
  }, [])

  // oxlint-disable-next-line react/exhaustive-effect-dependencies
  React.useEffect(() => abortAllUploads, [abortAllUploads, channelId])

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
        launchChatAttachmentUpload({
          channelId,
          entry,
          controllersRef,
          queryClient,
          updateItem,
        })
      }
    },
    [channelId, queryClient, updateItem]
  )

  const removeAttachment = React.useCallback(
    (localId: string) => {
      controllersRef.current.get(localId)?.abort()
      controllersRef.current.delete(localId)
      setScopedQueue((prev) =>
        prev.channelId !== channelId
          ? prev
          : { channelId, items: prev.items.filter((i) => i.localId !== localId) }
      )
    },
    [channelId]
  )

  const clearAttachments = React.useCallback(() => {
    abortAllUploads()
    setScopedQueue({ channelId, items: [] })
  }, [abortAllUploads, channelId])

  const readyAttachments = React.useMemo(
    () =>
      items.map((i) => i.uploadedInput).filter((x): x is SendMessageAttachmentInput => Boolean(x)),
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
