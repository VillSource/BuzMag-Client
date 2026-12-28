// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"

const { mutateAsyncMock, toastAddMock, validateMock } = vi.hoisted(() => ({
  mutateAsyncMock: vi.fn(),
  toastAddMock: vi.fn(),
  validateMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/hooks/use-files-queries", () => ({
  useUploadFilePipelineMutation: () => ({ mutateAsync: mutateAsyncMock }),
}))
vi.mock("@/lib/files/file-categories", async (importOriginal) => {
  const actual = await importOriginal<typeof CatMod>()
  return { ...actual, validateFileForUpload: validateMock }
})

import type * as CatMod from "@/lib/files/file-categories"
import { useFileUploadQueue } from "@/hooks/use-file-upload-queue"

const resources: FileOwnerTypeResource[] = [
  { ownerType: "MyFiles", defaultVisibility: "Private" } as FileOwnerTypeResource,
  { ownerType: "PublicDocs", defaultVisibility: "Public" } as FileOwnerTypeResource,
]

describe("useFileUploadQueue", () => {
  beforeEach(() => {
    mutateAsyncMock.mockReset()
    toastAddMock.mockReset()
    validateMock.mockReset().mockReturnValue({ valid: true, category: "document" })
  })

  afterEach(() => {
    cleanup()
  })

  it("deduplicates appended files, updates visibility on ownerType change, and removes entries", () => {
    const f1 = new File(["hello"], "doc.txt", { type: "text/plain", lastModified: 100 })
    const dup = new File(["hello"], "doc.txt", { type: "text/plain", lastModified: 100 })
    const { result } = renderHook(() =>
      useFileUploadQueue({
        resources,
        defaultOwnerType: "MyFiles",
        ownerId: "u-1",
        initialFiles: [f1],
        onAllUploaded: vi.fn(),
      })
    )

    expect(result.current.visibility).toBe("Private")
    expect(result.current.readyCount).toBe(1)

    act(() => {
      result.current.appendFiles([dup])
    })
    expect(result.current.queue).toHaveLength(1)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "info", title: "Skipped duplicate file" })
    )

    act(() => {
      result.current.handleOwnerTypeChange("PublicDocs")
    })
    expect(result.current.ownerType).toBe("PublicDocs")
    expect(result.current.visibility).toBe("Public")

    act(() => {
      result.current.removeEntry(result.current.queue[0].id)
    })
    expect(result.current.queue).toHaveLength(0)
  })

  it("uploads valid files, tracks progress, calls onAllUploaded and onUploadComplete", async () => {
    const onAllUploaded = vi.fn()
    const onUploadComplete = vi.fn()
    mutateAsyncMock.mockImplementation(
      async (input: { onStageChange: (s: string) => void; onProgress: (p: number) => void }) => {
        input.onStageChange("uploading")
        input.onProgress(50)
        return { id: "uploaded-1" }
      }
    )

    const f1 = new File(["abc"], "a.txt", { type: "text/plain", lastModified: 1 })
    const { result } = renderHook(() =>
      useFileUploadQueue({
        resources,
        defaultOwnerType: "MyFiles",
        ownerId: "u-1",
        initialFiles: [f1],
        onAllUploaded,
        onUploadComplete,
      })
    )

    await act(async () => {
      await result.current.handleUploadAll()
    })

    expect(result.current.queue[0].status).toBe("done")
    expect(result.current.queue[0].progress).toBe(100)
    expect(onUploadComplete).toHaveBeenCalledWith("MyFiles")
    expect(onAllUploaded).toHaveBeenCalledTimes(1)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "success", title: "File uploaded" })
    )
  })

  it("marks failed uploads as error, skips invalid items, and handles abort cleanly", async () => {
    validateMock
      .mockReturnValueOnce({ valid: false, category: "other", error: "Too large" })
      .mockReturnValueOnce({ valid: true, category: "document" })
    mutateAsyncMock.mockRejectedValueOnce(new Error("Upload exploded"))
    const onAllUploaded = vi.fn()

    const bad = new File(["big"], "bad.bin", { lastModified: 1 })
    const good = new File(["ok"], "ok.txt", { lastModified: 2 })
    const { result } = renderHook(() =>
      useFileUploadQueue({
        resources,
        defaultOwnerType: "MyFiles",
        ownerId: null,
        initialFiles: [bad, good],
        onAllUploaded,
      })
    )

    expect(result.current.readyCount).toBe(1)

    await act(async () => {
      await result.current.handleUploadAll()
    })
    expect(result.current.queue[0].status).toBe("invalid")
    expect(result.current.queue[1].status).toBe("error")
    expect(result.current.queue[1].error).toBe("Upload exploded")
    expect(onAllUploaded).not.toHaveBeenCalled()

    let rejectPending: ((err: Error) => void) | undefined
    mutateAsyncMock.mockImplementationOnce(
      () =>
        new Promise((_res, rej) => {
          rejectPending = rej
        })
    )
    let uploadPromise: Promise<void> | undefined
    act(() => {
      uploadPromise = result.current.handleUploadAll()
    })
    act(() => {
      result.current.handleCancelUpload()
      const abortErr = new Error("Aborted")
      abortErr.name = "AbortError"
      rejectPending?.(abortErr)
    })
    await act(async () => {
      await uploadPromise
    })
    expect(result.current.queue[1].status).toBe("ready")
  })
})
