// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { createQueryWrapper } from "@/test/utils"

const { canDisplayMock, fetchAndWaitMock, enqueueMock, getCachedDownscaledMock, getMaxDimMock } =
  vi.hoisted(() => ({
    canDisplayMock: vi.fn(),
    fetchAndWaitMock: vi.fn(),
    enqueueMock: vi.fn(),
    getCachedDownscaledMock: vi.fn(),
    getMaxDimMock: vi.fn(() => 256),
  }))

vi.mock("@/lib/files/thumbnail-downscaler", () => ({
  getCachedDownscaledThumbnail: getCachedDownscaledMock,
  getThumbnailMaxDimension: getMaxDimMock,
}))

vi.mock("@/lib/files/thumbnail-load-queue", () => ({
  canDisplayFileThumbnail: canDisplayMock,
  fetchAndWaitForThumbnail: fetchAndWaitMock,
  privateThumbnailQueue: { enqueue: enqueueMock },
}))

import { useFileThumbnail } from "@/hooks/use-file-thumbnail"

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "f-1",
    originalFileName: "photo.png",
    contentType: "image/png",
    publicUrl: "https://cdn.example/photo.png",
    ...overrides,
  } as NormalizedFileAsset
}

describe("useFileThumbnail", () => {
  beforeEach(() => {
    canDisplayMock.mockReset().mockReturnValue(true)
    fetchAndWaitMock.mockReset()
    enqueueMock.mockReset().mockImplementation(() => vi.fn())
    getCachedDownscaledMock.mockReset().mockReturnValue(null)
  })

  afterEach(() => {
    cleanup()
  })

  it("returns idle state when file is ineligible or not visible", () => {
    canDisplayMock.mockReturnValue(false)
    const ineligible = renderHook(
      () => useFileThumbnail({ file: makeFile(), isVisible: true, hasBeenVisible: true }),
      { wrapper: createQueryWrapper() }
    )
    expect(ineligible.result.current).toMatchObject({
      src: null,
      imageLoaded: false,
      isLoading: false,
      hasError: false,
    })
    expect(enqueueMock).not.toHaveBeenCalled()

    canDisplayMock.mockReturnValue(true)
    const hidden = renderHook(
      () => useFileThumbnail({ file: makeFile(), isVisible: false, hasBeenVisible: false }),
      { wrapper: createQueryWrapper() }
    )
    expect(hidden.result.current.isLoading).toBe(false)
    expect(enqueueMock).not.toHaveBeenCalled()
  })

  it("uses cached downscaled thumbnail immediately without enqueueing", () => {
    getCachedDownscaledMock.mockReturnValue("blob:thumb-cached")
    const { result } = renderHook(
      () => useFileThumbnail({ file: makeFile(), isVisible: false, hasBeenVisible: true }),
      { wrapper: createQueryWrapper() }
    )

    expect(result.current.src).toBe("blob:thumb-cached")
    expect(result.current.isLoading).toBe(true)
    expect(enqueueMock).not.toHaveBeenCalled()

    act(() => {
      result.current.handleImageLoad()
    })
    expect(result.current.imageLoaded).toBe(true)
    expect(result.current.isLoading).toBe(false)
  })

  it("enqueues thumbnail fetch, transitions to loaded and error states, and resets failure when publicUrl changes", () => {
    const settleFn = vi.fn()
    let capturedArgs:
      | {
          onResolved: (res: { src: string; isDownscaled: boolean }) => void
          onFailed: () => void
          registerSettle: (fn: () => void) => void
        }
      | undefined

    enqueueMock.mockImplementation((job: { run: (signal: AbortSignal) => unknown }) => {
      job.run(new AbortController().signal)
      return vi.fn()
    })
    fetchAndWaitMock.mockImplementation((args: typeof capturedArgs) => {
      capturedArgs = args
      args?.registerSettle(settleFn)
      return Promise.resolve()
    })

    const { result, rerender } = renderHook(
      ({ file }: { file: NormalizedFileAsset }) =>
        useFileThumbnail({ file, isVisible: true, hasBeenVisible: true }),
      { initialProps: { file: makeFile() }, wrapper: createQueryWrapper() }
    )

    expect(enqueueMock).toHaveBeenCalledTimes(1)
    act(() => {
      capturedArgs?.onResolved({ src: "blob:resolved", isDownscaled: true })
    })
    expect(result.current.src).toBe("blob:resolved")
    expect(result.current.isLoading).toBe(true)

    act(() => {
      result.current.handleImageLoad()
    })
    expect(result.current.imageLoaded).toBe(true)
    expect(settleFn).toHaveBeenCalledTimes(1)

    act(() => {
      result.current.handleImageError()
    })
    expect(result.current.hasError).toBe(true)
    expect(result.current.src).toBeNull()

    rerender({ file: makeFile({ publicUrl: "https://cdn.example/photo-v2.png" }) })
    expect(result.current.hasError).toBe(false)
  })
})
