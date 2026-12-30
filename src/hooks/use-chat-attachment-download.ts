import { useMutation } from "@tanstack/react-query"
import { getFileDownloadUrl } from "@/api/generated/clients/files/getFileDownloadUrl"
import { useGetFileDownloadUrl } from "@/api/generated/hooks/files/useGetFileDownloadUrl"
import { useGetFileMetadata } from "@/api/generated/hooks/files/useGetFileMetadata"
import { toast } from "@/components/ui/toast"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"
import {
  formatApiErrorMessage,
  normalizeFileAsset,
  parseDownloadUrlResponse,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import { resolveFileCategory } from "@/lib/files/file-categories"
import { triggerBrowserDownload } from "@/lib/files/file-upload-transport"
import i18n from "@/lib/i18n"

export const CHAT_CHANNEL_OWNER_TYPE = "ChatChannel"

const FILE_METADATA_STALE_MS = 5 * 60_000

export function useChatFileMetadata(fileAssetId: string | null | undefined, enabled = true) {
  return useGetFileMetadata<NormalizedFileAsset | null>(
    { path: { id: fileAssetId ?? "" } },
    {
      query: {
        enabled: Boolean(fileAssetId) && enabled,
        select: normalizeFileAsset,
        staleTime: FILE_METADATA_STALE_MS,
      },
    }
  )
}

export function mergeFileAssetMetadata(
  fallback: { fileName: string; contentType: string; sizeBytes: number },
  asset?: NormalizedFileAsset | null
) {
  const serverName = asset?.originalFileName.trim()
  const serverType = asset?.contentType.trim()
  const fileName = serverName && serverName !== "Untitled" ? serverName : fallback.fileName
  const contentType =
    serverType && serverType.toLowerCase() !== "application/octet-stream"
      ? serverType
      : fallback.contentType
  const sizeBytes =
    asset && Number.isFinite(asset.sizeBytes) && asset.sizeBytes > 0
      ? asset.sizeBytes
      : fallback.sizeBytes
  return { fileName, contentType, sizeBytes }
}

export function resolveAttachmentMetadata(
  attachment: NormalizedChatAttachment,
  serverAsset?: NormalizedFileAsset | null
) {
  return mergeFileAssetMetadata(
    {
      fileName: attachment.originalFileName,
      contentType: attachment.contentType,
      sizeBytes: attachment.sizeBytes,
    },
    serverAsset
  )
}

export function useChatAttachmentInlineUrl(attachment: NormalizedChatAttachment, enabled: boolean) {
  const hasDirectHttpUrl = /^https?:\/\//i.test(attachment.url)
  const shouldFetchPresigned = enabled && Boolean(attachment.fileAssetId) && !hasDirectHttpUrl

  const urlQuery = useGetFileDownloadUrl<string | null>(
    {
      path: { id: attachment.fileAssetId ?? "" },
      query: { inline: true },
    },
    {
      query: {
        enabled: shouldFetchPresigned,
        select: parseDownloadUrlResponse,
        staleTime: 60_000,
      },
    }
  )

  return {
    url: hasDirectHttpUrl ? attachment.url : (urlQuery.data ?? attachment.url),
    isLoading: shouldFetchPresigned && urlQuery.isLoading,
  }
}

export function useDownloadChatAttachmentMutation() {
  return useMutation({
    mutationFn: async (attachment: NormalizedChatAttachment) => {
      if (attachment.fileAssetId) {
        const raw = await getFileDownloadUrl({
          path: { id: attachment.fileAssetId },
          query: { inline: false },
          throwOnError: true,
        }).unwrap()
        const resolved = parseDownloadUrlResponse(raw) ?? attachment.url
        if (resolved) {
          triggerBrowserDownload(resolved, attachment.originalFileName)
          return resolved
        }
      }
      if (!attachment.url) {
        throw new Error(i18n.t("chatUi.feedback.attachmentNoDownloadUrl"))
      }
      triggerBrowserDownload(attachment.url, attachment.originalFileName)
      return attachment.url
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: i18n.t("chatUi.feedback.downloadFailed"),
        description: formatApiErrorMessage(
          err,
          i18n.t("chatUi.feedback.downloadAttachmentFallback")
        ),
      })
    },
  })
}

export function toPreviewableFileAsset(
  att: NormalizedChatAttachment,
  channelId: string
): NormalizedFileAsset {
  return {
    id: att.fileAssetId?.trim() || att.id,
    ownerType: CHAT_CHANNEL_OWNER_TYPE,
    ownerId: channelId,
    originalFileName: att.originalFileName,
    contentType: att.contentType,
    sizeBytes: att.sizeBytes,
    visibility: "Private",
    status: "Available",
    scanStatus: 0,
    createdAtUtc: new Date().toISOString(),
    publicUrl: /^https?:\/\//i.test(att.url) ? att.url : null,
    createdByUserId: "",
    deletedOnUtc: null,
    deletedBy: null,
    category: resolveFileCategory(att.originalFileName, att.contentType),
  }
}
