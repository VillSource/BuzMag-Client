import { useMutation } from "@tanstack/react-query"
import { getFileDownloadUrl } from "@/api/generated/clients/files/getFileDownloadUrl"
import { useGetFileDownloadUrl } from "@/api/generated/hooks/files/useGetFileDownloadUrl"
import { toast } from "@/components/ui/toast"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"
import {
  formatApiErrorMessage,
  parseDownloadUrlResponse,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import { resolveFileCategory } from "@/lib/files/file-categories"
import { triggerBrowserDownload } from "@/lib/files/file-upload-transport"

export const CHAT_CHANNEL_OWNER_TYPE = "ChatChannel"

export function useChatAttachmentInlineUrl(
  attachment: NormalizedChatAttachment,
  enabled: boolean
) {
  const hasDirectHttpUrl = /^https?:\/\//i.test(attachment.url)
  const shouldFetchPresigned =
    enabled && Boolean(attachment.fileAssetId) && !hasDirectHttpUrl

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
        throw new Error("No download URL available for this attachment.")
      }
      triggerBrowserDownload(attachment.url, attachment.originalFileName)
      return attachment.url
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Download failed",
        description: formatApiErrorMessage(err, "Could not download attachment."),
      })
    },
  })
}

export function toPreviewableFileAsset(
  att: NormalizedChatAttachment,
  channelId: string
): NormalizedFileAsset {
  return {
    id: att.fileAssetId ?? att.id,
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
