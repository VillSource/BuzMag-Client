// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  setSecondaryNavCollapsedMock,
  useDetailMock,
  useVersionsMock,
  handleSaveMock,
  cancelPendingMock,
  setAsyncStatusMock,
  setLastSavedAtMock,
  runSaveMock,
} = vi.hoisted(() => ({
  setSecondaryNavCollapsedMock: vi.fn(),
  useDetailMock: vi.fn(),
  useVersionsMock: vi.fn(),
  handleSaveMock: vi.fn(),
  cancelPendingMock: vi.fn(),
  setAsyncStatusMock: vi.fn(),
  setLastSavedAtMock: vi.fn(),
  runSaveMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/shell/shell-chrome-context", () => ({
  useImmersiveMobileShell: vi.fn(),
  useShellChrome: () => ({
    isSecondaryNavCollapsed: false,
    setSecondaryNavCollapsed: setSecondaryNavCollapsedMock,
  }),
}))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-workflow-elk-layout", () => ({ scheduleElkHydration: vi.fn() }))
vi.mock("@/hooks/use-workflow-catalog", () => ({
  useWorkflowCatalog: () => ({
    descriptorMap: new Map(),
    isLoadingCatalog: false,
    refetchCatalog: vi.fn(),
  }),
}))
vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionDetail: useDetailMock,
  useWorkflowDefinitionVersions: useVersionsMock,
  useWorkflowDefinitionMutations: () => ({}),
}))
vi.mock("@/hooks/use-workflow-auto-save", () => ({
  buildHydratedKey: (m: { definitionId?: string; version?: number }) =>
    `${m.definitionId}:${m.version}`,
  useStudioDebouncedAutoSave: () => ({
    saveStatus: "saved",
    lastSavedAt: null,
    cancelPending: cancelPendingMock,
    setAsyncStatus: setAsyncStatusMock,
    setLastSavedAt: setLastSavedAtMock,
    runSave: runSaveMock,
  }),
  useStudioSaveShortcuts: vi.fn(),
  useStudioSerializationActions: () => ({
    saveDraftForTick: vi.fn(),
    handleSave: handleSaveMock,
  }),
}))

import { useAutoCollapseSecondaryNav, useWorkflowStudio } from "@/hooks/use-workflow-studio"

describe("use-workflow-studio", () => {
  beforeEach(() => {
    setSecondaryNavCollapsedMock.mockReset()
    handleSaveMock.mockReset().mockResolvedValue(undefined)
    cancelPendingMock.mockReset()
    setAsyncStatusMock.mockReset()
    setLastSavedAtMock.mockReset()
    runSaveMock.mockReset()
    useDetailMock.mockReset().mockReturnValue({
      data: {
        definitionId: "def-1",
        version: 1,
        name: "Leave",
        root: { id: "root", type: "Elsa.Flowchart", activities: [], connections: [] },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    useVersionsMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("collapses secondary nav on desktop and restores previous value on unmount", () => {
    const { unmount } = renderHook(() => useAutoCollapseSecondaryNav(false))
    expect(setSecondaryNavCollapsedMock).toHaveBeenCalledWith(true)
    unmount()
    expect(setSecondaryNavCollapsedMock).toHaveBeenLastCalledWith(false)

    setSecondaryNavCollapsedMock.mockClear()
    renderHook(() => useAutoCollapseSecondaryNav(true))
    expect(setSecondaryNavCollapsedMock).not.toHaveBeenCalled()
  })

  it("hydrates draftModel, handles publish success/error status, and updates workflow metadata", async () => {
    const { result } = renderHook(() => useWorkflowStudio("def-1"))
    expect(result.current.draftModel?.definitionId).toBe("def-1")

    act(() => {
      result.current.updateWorkflowMeta({ name: "Leave v2" })
    })
    expect(result.current.draftModel?.name).toBe("Leave v2")
    expect(result.current.history.isDirty).toBe(true)

    await act(async () => {
      await result.current.handleSave(true)
    })
    expect(cancelPendingMock).toHaveBeenCalledTimes(1)
    expect(handleSaveMock).toHaveBeenCalledWith(true)
    expect(setAsyncStatusMock).toHaveBeenCalledWith("saving")
    expect(setAsyncStatusMock).toHaveBeenLastCalledWith("saved")
    expect(setLastSavedAtMock).toHaveBeenCalledTimes(1)

    handleSaveMock.mockRejectedValueOnce(new Error("Server 500"))
    await act(async () => {
      await result.current.handleSave(true)
    })
    expect(setAsyncStatusMock).toHaveBeenLastCalledWith("error")
  })
})
