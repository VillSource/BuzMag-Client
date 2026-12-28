// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

const { toastAddMock, visMutMock, delMutMock, resMutMock, dlMutMock } = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  visMutMock: vi.fn(),
  delMutMock: vi.fn(),
  resMutMock: vi.fn(),
  dlMutMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/hooks/use-files-queries", () => ({
  useFilesVisibilityMutation: () => ({ mutate: visMutMock, isPending: false }),
  useFilesDeleteMutation: () => ({ mutate: delMutMock, isPending: false }),
  useFilesRestoreMutation: () => ({ mutate: resMutMock, isPending: false }),
  useFilesDownloadMutation: () => ({ mutate: dlMutMock, isPending: false }),
}))

import { useFilesActions } from "@/hooks/use-files-actions"

const sampleFile: NormalizedFileAsset = {
  id: "f-1",
  originalFileName: "report.pdf",
  visibility: "Private",
  publicUrl: "https://cdn.example/report.pdf",
} as NormalizedFileAsset

describe("useFilesActions", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    visMutMock.mockReset()
    delMutMock.mockReset()
    resMutMock.mockReset()
    dlMutMock.mockReset()
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("copies public link and shows error toast when clipboard denies access", async () => {
    const { result } = renderHook(() =>
      useFilesActions({ onFileRemoved: vi.fn(), onFileUpdated: vi.fn() })
    )

    await act(async () => {
      await result.current.handleCopyPublicUrl(sampleFile)
    })
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("https://cdn.example/report.pdf")
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Public link copied",
      description: "report.pdf",
    })

    toastAddMock.mockClear()
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) },
    })
    await act(async () => {
      await result.current.handleCopyPublicUrl(sampleFile)
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Could not copy link" })
    )
  })

  it("handles download, visibility toggle, delete, and restore with duplicate-click guards", () => {
    const onFileRemoved = vi.fn()
    const onFileUpdated = vi.fn()
    const { result } = renderHook(() => useFilesActions({ onFileRemoved, onFileUpdated }))

    act(() => {
      result.current.handleDownload(sampleFile)
      result.current.handleToggleVisibility(sampleFile, "Public")
      result.current.handleConfirmDelete(sampleFile)
      result.current.handleRestore(sampleFile)
    })

    expect(dlMutMock).toHaveBeenCalledTimes(1)
    expect(visMutMock).toHaveBeenCalledTimes(1)
    expect(delMutMock).toHaveBeenCalledTimes(1)
    expect(resMutMock).toHaveBeenCalledTimes(1)

    const visOpts = visMutMock.mock.calls[0][1] as {
      onSuccess: (dto: { visibility: string; publicUrl: string }) => void
      onSettled: () => void
    }
    const delOpts = delMutMock.mock.calls[0][1] as { onSuccess: () => void; onSettled: () => void }
    const resOpts = resMutMock.mock.calls[0][1] as { onSuccess: () => void; onSettled: () => void }

    act(() => {
      result.current.handleDownload(sampleFile)
    })
    expect(dlMutMock).toHaveBeenCalledTimes(1)

    act(() => {
      visOpts.onSuccess({ visibility: "Public", publicUrl: "https://cdn.example/pub.pdf" })
      visOpts.onSettled()
      delOpts.onSuccess()
      delOpts.onSettled()
      resOpts.onSuccess()
      resOpts.onSettled()
    })

    expect(onFileUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ visibility: "Public", publicUrl: "https://cdn.example/pub.pdf" })
    )
    expect(onFileRemoved).toHaveBeenCalledTimes(2)
    expect(result.current.deletingFileId).toBeNull()
  })
})
