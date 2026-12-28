// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const {
  navigateMock,
  useAuthMock,
  useOwnerTypesMock,
  useMyFilesMock,
  useSharedFilesMock,
  useTrashedFilesMock,
  useFilesActionsMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  useAuthMock: vi.fn(),
  useOwnerTypesMock: vi.fn(),
  useMyFilesMock: vi.fn(),
  useSharedFilesMock: vi.fn(),
  useTrashedFilesMock: vi.fn(),
  useFilesActionsMock: vi.fn(),
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
}))
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: useAuthMock,
}))
vi.mock("@/hooks/use-files-queries", () => ({
  useFileOwnerTypesQuery: useOwnerTypesMock,
  useMyFilesPagedQuery: useMyFilesMock,
  useSharedFilesPagedQuery: useSharedFilesMock,
  useTrashedFilesPagedQuery: useTrashedFilesMock,
}))
vi.mock("@/hooks/use-files-actions", () => ({
  useFilesActions: useFilesActionsMock,
}))

import { useFilesWorkspace } from "@/hooks/use-files-workspace"

describe("useFilesWorkspace", () => {
  beforeEach(() => {
    navigateMock.mockReset()
    useAuthMock.mockReturnValue({ user: { profile: { sub: "u-1" } }, userProfile: { id: "u-1" } })
    useOwnerTypesMock.mockReturnValue({
      isLoading: false,
      data: [
        {
          ownerType: "MyFiles",
          slug: "my-files",
          label: "My Files",
          allowUpload: true,
          isReadOnly: false,
          defaultVisibility: "Private",
        },
        {
          ownerType: "Archive",
          slug: "archive",
          label: "Archive",
          allowUpload: false,
          isReadOnly: true,
          defaultVisibility: "Private",
        },
      ],
    })
    useMyFilesMock.mockReturnValue({ data: { items: [], totalPages: 1 } })
    useSharedFilesMock.mockReturnValue({ data: { items: [], totalPages: 1 } })
    useTrashedFilesMock.mockReturnValue({ data: { items: [], totalPages: 1 } })
    useFilesActionsMock.mockReturnValue({
      handleDownload: vi.fn(),
      handleCopyPublicUrl: vi.fn(),
      handleToggleVisibility: vi.fn(),
      handleConfirmDelete: vi.fn(),
      handleRestore: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("derives uploadableResources, navigates between views, and guards upload when view disallows it", () => {
    const { result } = renderHook(() => useFilesWorkspace("all"))
    expect(result.current.uploadableResources).toHaveLength(1)
    expect(result.current.defaultUploadOwnerType).toBe("MyFiles")
    expect(result.current.currentUserId).toBe("u-1")

    act(() => {
      result.current.handleSelectView("shared")
      result.current.handleBackToResources()
    })
    expect(navigateMock).toHaveBeenNthCalledWith(1, {
      to: "/files/$view",
      params: { view: "shared" },
    })
    expect(navigateMock).toHaveBeenNthCalledWith(2, { to: "/files" })

    const trash = renderHook(() => useFilesWorkspace("trash"))
    act(() => {
      trash.result.current.handleOpenUpload([new File(["x"], "a.txt")])
    })
    expect(trash.result.current.uploadDialogOpen).toBe(false)
    expect(useTrashedFilesMock).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }))
  })
})
