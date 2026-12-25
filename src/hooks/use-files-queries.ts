import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fileOwnerTypeAdapter } from "@/adapters"
import { finalizeFileUpload } from "@/api/generated/clients/files/finalizeFileUpload"
import { getFileDownloadUrl } from "@/api/generated/clients/files/getFileDownloadUrl"
import { requestFileUploadUrl } from "@/api/generated/clients/files/requestFileUploadUrl"
import { useChangeFileVisibility } from "@/api/generated/hooks/files/useChangeFileVisibility"
import { useDeleteFile } from "@/api/generated/hooks/files/useDeleteFile"
import { useGetFileDownloadUrl } from "@/api/generated/hooks/files/useGetFileDownloadUrl"
import {
  getFileMetadataQueryKey,
  useGetFileMetadata,
} from "@/api/generated/hooks/files/useGetFileMetadata"
import {
  listMyFilesQueryKey,
  useListMyFiles,
} from "@/api/generated/hooks/files/useListMyFiles"
import {
  listSharedFilesQueryKey,
  useListSharedFiles,
} from "@/api/generated/hooks/files/useListSharedFiles"
import {
  listTrashedFilesQueryKey,
  useListTrashedFiles,
} from "@/api/generated/hooks/files/useListTrashedFiles"
import { useRestoreFile } from "@/api/generated/hooks/files/useRestoreFile"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import {
  normalizeFileAsset,
  parseDownloadUrlResponse,
  parsePagedFilesResponse,
  parseUploadUrlResponse,
  type NormalizedFileAsset,
  type PagedFilesResult,
} from "@/lib/files/file-api-parsers"
import {
  inferContentType,
  validateFileForUpload,
} from "@/lib/files/file-categories"
import {
  patchFileItemsInRaw,
  resolveUploadedAsset,
  triggerBrowserDownload,
  uploadBlobToPresignedUrl,
} from "@/lib/files/file-upload-transport"

export const filesExtraQueryKeys = {
  ownerTypes: ["files", "owner-types"] as const,
}

export function useFileOwnerTypesQuery() {
  return useQuery({
    queryKey: filesExtraQueryKeys.ownerTypes,
    queryFn: () => fileOwnerTypeAdapter.getOwnerTypes(),
    staleTime: 5 * 60_000,
  })
}

interface PagedQueryOptions {
  page: number
  pageSize: number
  enabled?: boolean
}

export function useMyFilesPagedQuery(options: PagedQueryOptions) {
  return useListMyFiles<PagedFilesResult>(
    { query: { page: options.page, pageSize: options.pageSize } },
    {
      query: {
        enabled: options.enabled ?? true,
        placeholderData: keepPreviousData,
        select: (raw) =>
          parsePagedFilesResponse(raw, options.page, options.pageSize),
      },
    }
  )
}

export function useSharedFilesPagedQuery(options: PagedQueryOptions) {
  return useListSharedFiles<PagedFilesResult>(
    { query: { page: options.page, pageSize: options.pageSize } },
    {
      query: {
        enabled: options.enabled ?? true,
        placeholderData: keepPreviousData,
        select: (raw) =>
          parsePagedFilesResponse(raw, options.page, options.pageSize),
      },
    }
  )
}

export function useTrashedFilesPagedQuery(options: PagedQueryOptions) {
  return useListTrashedFiles<PagedFilesResult>(
    { query: { pageNumber: options.page, pageSize: options.pageSize } },
    {
      query: {
        enabled: options.enabled ?? true,
        placeholderData: keepPreviousData,
        select: (raw) =>
          parsePagedFilesResponse(raw, options.page, options.pageSize),
      },
    }
  )
}

export function useFileMetadataDetailQuery(fileId: string | undefined) {
  return useGetFileMetadata<NormalizedFileAsset | null>(
    { path: { id: fileId ?? "" } },
    { query: { enabled: Boolean(fileId), select: (raw) => normalizeFileAsset(raw) } }
  )
}

export function useFileInlinePreviewUrlQuery(options: { fileId: string | undefined; enabled: boolean }) {
  return useGetFileDownloadUrl<string | null>(
    { path: { id: options.fileId ?? "" }, query: { inline: true } },
    {
      query: {
        enabled: options.enabled && Boolean(options.fileId),
        select: (raw) => parseDownloadUrlResponse(raw),
        staleTime: 60_000,
      },
    }
  )
}

function invalidateFileLists(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: listMyFilesQueryKey() })
  void queryClient.invalidateQueries({ queryKey: listSharedFilesQueryKey() })
  void queryClient.invalidateQueries({ queryKey: listTrashedFilesQueryKey() })
}

function removeFileFromPagedCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  fileId: string
) {
  for (const queryKey of [
    listMyFilesQueryKey(),
    listSharedFilesQueryKey(),
    listTrashedFilesQueryKey(),
  ]) {
    queryClient.setQueriesData({ queryKey }, (old) =>
      patchFileItemsInRaw(old, fileId)
    )
  }
}

export interface UploadFileInput {
  file: File
  ownerType: string
  ownerId: string | null
  visibility: VisibilityKey
  signal?: AbortSignal
  onStageChange?: (stage: "requesting" | "uploading" | "finalizing") => void
  onProgress?: (percent: number) => void
}

export function useUploadFilePipelineMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UploadFileInput) => {
      const validation = validateFileForUpload(input.file)
      if (!validation.valid || !validation.category) {
        throw new Error(validation.error ?? "File validation failed.")
      }

      const contentType = inferContentType(input.file)
      input.onStageChange?.("requesting")
      const rawMint = await requestFileUploadUrl({
        body: {
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          fileName: input.file.name,
          contentType,
          sizeBytes: input.file.size,
          visibility: input.visibility,
          category: validation.category,
        },
        throwOnError: true,
      }).unwrap()

      const { fileId, uploadUrl, headers } = parseUploadUrlResponse(rawMint)

      input.onStageChange?.("uploading")
      await uploadBlobToPresignedUrl({
        uploadUrl,
        file: input.file,
        contentType,
        headers,
        signal: input.signal,
        onProgress: input.onProgress,
      })

      input.onStageChange?.("finalizing")
      const finalized = await finalizeFileUpload({
        path: { id: fileId },
        throwOnError: true,
      }).unwrap()

      return resolveUploadedAsset(
        finalized,
        fileId,
        uploadUrl,
        input.visibility
      )
    },
    onSuccess: () => {
      invalidateFileLists(queryClient)
    },
  })
}

export function useFilesVisibilityMutation() {
  const queryClient = useQueryClient()
  return useChangeFileVisibility({
    mutation: {
      onSuccess: (data, variables) => {
        const key = getFileMetadataQueryKey({ path: variables.path })
        queryClient.setQueryData(key, data)
        invalidateFileLists(queryClient)
        void queryClient.invalidateQueries({ queryKey: key })
      },
    },
  })
}

export function useFilesDeleteMutation() {
  const queryClient = useQueryClient()
  return useDeleteFile({
    mutation: {
      onSuccess: (_data, variables) => {
        removeFileFromPagedCaches(queryClient, variables.path.id)
        invalidateFileLists(queryClient)
      },
    },
  })
}

export function useFilesRestoreMutation() {
  const queryClient = useQueryClient()
  return useRestoreFile({
    mutation: {
      onSuccess: (_data, variables) => {
        removeFileFromPagedCaches(queryClient, variables.path.id)
        invalidateFileLists(queryClient)
      },
    },
  })
}

export function useFilesDownloadMutation() {
  return useMutation({
    mutationFn: async (file: Pick<NormalizedFileAsset, "id" | "originalFileName" | "publicUrl">) => {
      const raw = await getFileDownloadUrl({
        path: { id: file.id },
        query: { inline: false },
        throwOnError: true,
      }).unwrap()
      const url = parseDownloadUrlResponse(raw) ?? file.publicUrl
      if (!url) {
        throw new Error("Could not obtain a download URL for this file.")
      }
      triggerBrowserDownload(url, file.originalFileName)
      return url
    },
  })
}
