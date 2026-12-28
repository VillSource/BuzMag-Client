// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getFileMetadataQueryKey } from "@/api/generated/hooks/files/useGetFileMetadata"
import { listMyFilesQueryKey } from "@/api/generated/hooks/files/useListMyFiles"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  requestUploadMock,
  uploadBlobMock,
  finalizeMock,
  getDownloadUrlMock,
  validateMock,
  compressMock,
  toastAddMock,
} = vi.hoisted(() => ({
  requestUploadMock: vi.fn(),
  uploadBlobMock: vi.fn(),
  finalizeMock: vi.fn(),
  getDownloadUrlMock: vi.fn(),
  validateMock: vi.fn(),
  compressMock: vi.fn(),
  toastAddMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/clients/files/requestFileUploadUrl", () => ({
  requestFileUploadUrl: (args: unknown) => ({ unwrap: () => requestUploadMock(args) }),
}))
vi.mock("@/api/generated/clients/files/finalizeFileUpload", () => ({
  finalizeFileUpload: (args: unknown) => ({ unwrap: () => finalizeMock(args) }),
}))
vi.mock("@/api/generated/clients/files/getFileDownloadUrl", () => ({
  getFileDownloadUrl: (args: unknown) => ({ unwrap: () => getDownloadUrlMock(args) }),
}))
vi.mock("@/lib/files/file-upload-transport", async (importOriginal) => {
  const actual = await importOriginal<typeof TransportMod>()
  return { ...actual, uploadBlobToPresignedUrl: uploadBlobMock }
})
vi.mock("@/lib/files/file-categories", async (importOriginal) => {
  const actual = await importOriginal<typeof CatMod>()
  return { ...actual, validateFileForUpload: validateMock }
})
vi.mock("@/lib/chat/chat-image-compression", () => ({
  compressChatImageForUpload: compressMock,
}))

import type * as CatMod from "@/lib/files/file-categories"
import type * as TransportMod from "@/lib/files/file-upload-transport"
import { useChatComposerAttachments } from "@/hooks/use-chat-attachments"

describe("useChatComposerAttachments", () => {
  beforeEach(() => {
    requestUploadMock.mockReset()
    uploadBlobMock.mockReset()
    finalizeMock.mockReset()
    getDownloadUrlMock.mockReset()
    toastAddMock.mockReset()
    validateMock.mockReset().mockReturnValue({ valid: true, category: "document" })
    compressMock.mockReset().mockImplementation(async ({ file }: { file: File }) => file)
  })

  afterEach(() => {
    cleanup()
  })

  it("ignores addFiles when channelId is empty", () => {
    const { result } = renderHook(() => useChatComposerAttachments(""), {
      wrapper: createQueryWrapper(),
    })

    act(() => {
      result.current.addFiles([new File(["a"], "a.txt")])
    })
    expect(result.current.items).toHaveLength(0)
    expect(requestUploadMock).not.toHaveBeenCalled()
  })

  it("uploads attachment, caches metadata, falls back to canonical download URL, and invalidates my files", async () => {
    const qc = createTestQueryClient()
    qc.setQueryData(listMyFilesQueryKey(), {})

    requestUploadMock.mockResolvedValue({
      fileId: "file-9",
      uploadUrl: "https://storage.example/put",
      headers: {},
    })
    uploadBlobMock.mockResolvedValue(undefined)
    finalizeMock.mockResolvedValue({
      id: "file-9",
      originalFileName: "notes.txt",
      contentType: "text/plain",
      sizeBytes: 5,
      publicUrl: null,
    })
    getDownloadUrlMock.mockRejectedValue(new Error("deferred"))

    const { result } = renderHook(() => useChatComposerAttachments("ch-1"), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      result.current.addFiles([new File(["hello"], "notes.txt", { type: "text/plain" })])
    })
    expect(result.current.isUploading).toBe(true)

    await waitFor(() => {
      expect(result.current.items[0]?.status).toBe("done")
    })
    expect(result.current.readyAttachments).toHaveLength(1)
    expect(result.current.readyAttachments[0]?.url).toBe("/api/v1/files/file-9/download-url")
    expect(qc.getQueryData(getFileMetadataQueryKey({ path: { id: "file-9" } }))).toBeDefined()
    expect(qc.getQueryState(listMyFilesQueryKey())?.isInvalidated).toBe(true)
  })

  it("marks rejected files as error with toast and supports removing/clearing attachments", async () => {
    validateMock.mockReturnValue({ valid: false, error: "File type blocked" })
    const { result } = renderHook(() => useChatComposerAttachments("ch-1"), {
      wrapper: createQueryWrapper(),
    })

    act(() => {
      result.current.addFiles([new File(["bad"], "bad.exe")])
    })

    await waitFor(() => {
      expect(result.current.items[0]?.status).toBe("error")
    })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "error",
      title: "Failed to upload bad.exe",
      description: "File type blocked",
    })

    act(() => {
      result.current.removeAttachment(result.current.items[0].localId)
    })
    expect(result.current.items).toHaveLength(0)

    act(() => {
      result.current.addFiles([new File(["x"], "x.exe")])
      result.current.clearAttachments()
    })
    expect(result.current.items).toHaveLength(0)
  })
})
