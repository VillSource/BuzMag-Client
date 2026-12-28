// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  useFilesDialogState,
  useFilesFilterState,
  useFilesWorkspaceSyncEffects,
} from "@/hooks/use-files-workspace-state"

describe("use-files-workspace-state", () => {
  afterEach(() => {
    cleanup()
  })

  it("tracks per-view page, resets to page 1 on filter change, and hides visibility filter when disallowed", () => {
    const { result, rerender } = renderHook(
      ({ viewId, canVis }: { viewId: string; canVis: boolean }) =>
        useFilesFilterState(viewId, canVis),
      { initialProps: { viewId: "all", canVis: true } }
    )

    act(() => {
      result.current.setPage(3)
    })
    expect(result.current.page).toBe(3)

    act(() => {
      result.current.setSearch("budget")
    })
    expect(result.current.page).toBe(1)
    expect(result.current.hasActiveFilters).toBe(true)

    act(() => {
      result.current.setVisibility("Public")
    })
    expect(result.current.visibility).toBe("Public")

    rerender({ viewId: "shared", canVis: false })
    expect(result.current.visibility).toBe("all")
    expect(result.current.page).toBe(1)

    act(() => {
      result.current.handleClearFilters()
    })
    expect(result.current.search).toBe("")
    expect(result.current.category).toBe("all")
    expect(result.current.hasActiveFilters).toBe(false)
  })

  it("updates/removes matching file overlays and resets all overlays", () => {
    const f1 = { id: "f1", originalFileName: "a.png", visibility: "Private" } as NormalizedFileAsset
    const f2 = { id: "f1", originalFileName: "a.png", visibility: "Public" } as NormalizedFileAsset
    const { result } = renderHook(() => useFilesDialogState())

    act(() => {
      result.current.setInspectedFile(f1)
      result.current.setPreviewFile(f1)
      result.current.setDeleteTarget(f1)
      result.current.handleFileUpdated(f2)
    })
    expect(result.current.inspectedFile?.visibility).toBe("Public")
    expect(result.current.previewFile?.visibility).toBe("Public")

    act(() => {
      result.current.handleFileRemoved("f1")
    })
    expect(result.current.inspectedFile).toBeNull()
    expect(result.current.previewFile).toBeNull()
    expect(result.current.deleteTarget).toBeNull()
  })

  it("clamps page to totalPages and clears filters/overlays when viewId changes", () => {
    const setPage = vi.fn()
    const clearFilters = vi.fn()
    const resetOverlays = vi.fn()

    const { rerender } = renderHook(
      ({ viewId, page, totalPages }: { viewId: string; page: number; totalPages?: number }) =>
        useFilesWorkspaceSyncEffects({
          viewId,
          page,
          totalPages,
          setPage,
          clearFilters,
          resetOverlays,
        }),
      { initialProps: { viewId: "all", page: 5, totalPages: 2 } }
    )

    expect(setPage).toHaveBeenCalledWith(2)
    expect(clearFilters).not.toHaveBeenCalled()

    rerender({ viewId: "trash", page: 1, totalPages: 1 })
    expect(clearFilters).toHaveBeenCalledTimes(1)
    expect(resetOverlays).toHaveBeenCalledTimes(1)
  })
})
