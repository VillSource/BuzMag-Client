// @vitest-environment jsdom
import type * as ReactQuery from "@tanstack/react-query"
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"

const {
  useIsMobileMock,
  useLocationMock,
  useRouterStateMock,
  useIsFetchingMock,
  useThemeMock,
  useAuthMock,
  useShellChromeMock,
  useShellBootstrapQueryMock,
  useNotificationsQueryMock,
  useUnreadCountQueryMock,
  useMyChannelsQueryMock,
  useAwaitingApprovalCountQueryMock,
  markAllMutateMock,
  signOutMock,
  toggleThemeMock,
  actionsMock,
} = vi.hoisted(() => ({
  useIsMobileMock: vi.fn(() => false),
  useLocationMock: vi.fn<() => { pathname: string; search?: { from?: string } }>(),
  useRouterStateMock: vi.fn(() => false),
  useIsFetchingMock: vi.fn(() => 0),
  toggleThemeMock: vi.fn(),
  signOutMock: vi.fn(),
  markAllMutateMock: vi.fn(),
  useThemeMock: vi.fn(),
  useAuthMock: vi.fn(),
  useShellChromeMock: vi.fn(),
  useShellBootstrapQueryMock: vi.fn(),
  useNotificationsQueryMock: vi.fn(),
  useUnreadCountQueryMock: vi.fn(),
  useMyChannelsQueryMock: vi.fn(),
  useAwaitingApprovalCountQueryMock: vi.fn(),
  actionsMock: {
    handleSelectModule: vi.fn(),
    handleSelectMenu: vi.fn(),
    handleSelectActiveModuleMenu: vi.fn(),
    handleBrandClick: vi.fn(),
    handleSelectModuleRoot: vi.fn(),
    handleSelectNotification: vi.fn(),
    handleSelectSearchAction: vi.fn(),
    handleNavigateOverlayPath: vi.fn(),
  },
}))

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof ReactQuery>()
  return {
    ...actual,
    useIsFetching: useIsFetchingMock,
  }
})

vi.mock("@tanstack/react-router", () => ({
  useLocation: useLocationMock,
  useRouterState: useRouterStateMock,
}))

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: useIsMobileMock }))
vi.mock("@/components/theme-context", () => ({ useTheme: useThemeMock }))
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: useAuthMock }))
vi.mock("@/components/shell/shell-chrome-context", () => ({ useShellChrome: useShellChromeMock }))
vi.mock("@/hooks/use-approval-queries", () => ({
  useAwaitingApprovalCountQuery: useAwaitingApprovalCountQueryMock,
}))
vi.mock("@/hooks/use-chat-queries", () => ({
  useMyChannelsQuery: useMyChannelsQueryMock,
}))
vi.mock("@/hooks/use-shell-navigation", () => ({
  useShellNavigation: () => actionsMock,
}))
vi.mock("@/hooks/use-shell-queries", () => ({
  useShellBootstrapQuery: useShellBootstrapQueryMock,
  useNotificationsQuery: useNotificationsQueryMock,
  useUnreadNotificationsCountQuery: useUnreadCountQueryMock,
  useMarkAllNotificationsReadMutation: () => ({ mutate: markAllMutateMock }),
}))

import { useAppShell } from "@/hooks/use-app-shell"

describe("useAppShell", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useIsMobileMock.mockReturnValue(false)
    useLocationMock.mockReturnValue({ pathname: "/approvals/inbox" })
    useRouterStateMock.mockReturnValue(false)
    useIsFetchingMock.mockReturnValue(0)
    toggleThemeMock.mockReset()
    signOutMock.mockReset()
    markAllMutateMock.mockReset()
    useThemeMock.mockReturnValue({ theme: "dark", toggleTheme: toggleThemeMock })
    useAuthMock.mockReturnValue({
      userProfile: { id: "u-1", name: "Ada", email: "ada@example.com" },
      signOut: signOutMock,
    })
    useShellChromeMock.mockReturnValue({
      isMobileImmersive: false,
      isSecondaryNavCollapsed: false,
    })
    useShellBootstrapQueryMock.mockReturnValue({
      isLoading: false,
      data: {
        defaultModuleId: "chat",
        user: { id: "fallback", name: "Fallback", email: "fb@example.com" },
        modules: [
          {
            id: "chat",
            name: "Chat",
            shortName: "Chat",
            iconName: "message-square",
            fullWorkspace: true,
            defaultMenuId: "inbox",
            sections: [],
          },
          {
            id: "approvals",
            name: "Approvals",
            shortName: "Approvals",
            iconName: "check",
            defaultMenuId: "inbox",
            sections: [
              {
                id: "main",
                label: "Main",
                items: [
                  { id: "inbox", label: "Inbox", iconName: "inbox" },
                  { id: "reviewed", label: "Reviewed", iconName: "archive" },
                  { id: "sent", label: "Sent", iconName: "file-text" },
                  { id: "delegated", label: "Delegated", iconName: "users" },
                ],
              },
            ],
          },
        ],
      },
    })
    useNotificationsQueryMock.mockReturnValue({
      data: [
        { id: "n1", read: false },
        { id: "n2", read: true },
      ],
    })
    useUnreadCountQueryMock.mockReturnValue({ data: undefined })
    useMyChannelsQueryMock.mockReturnValue({
      data: [{ unreadCount: 2 }, { unreadCount: 3 }],
    })
    useAwaitingApprovalCountQueryMock.mockReturnValue({ data: 4 })
  })

  afterEach(() => {
    cleanup()
  })

  it("tracks the originating approvals menu when only the task search changes", () => {
    const pathname = "/approvals/tasks/doc-123"
    useLocationMock.mockReturnValue({ pathname, search: { from: "sent" } })
    const { result, rerender } = renderHook(() => useAppShell(), { wrapper: createQueryWrapper() })
    expect(result.current.activeMenu?.id).toBe("sent")

    useLocationMock.mockReturnValue({ pathname, search: { from: "delegated" } })
    rerender()
    expect(result.current.activeMenu?.id).toBe("delegated")

    useLocationMock.mockReturnValue({ pathname, search: { from: "inbox" } })
    rerender()
    expect(result.current.activeMenu?.id).toBe("inbox")

    useLocationMock.mockReturnValue({ pathname, search: { from: "reviewed" } })
    rerender()
    expect(result.current.activeMenu?.id).toBe("reviewed")
  })

  it.each([{}, { from: "unknown" }])("defaults direct task links to the inbox for %j", (search) => {
    useLocationMock.mockReturnValue({ pathname: "/approvals/tasks/doc-123", search })
    const { result } = renderHook(() => useAppShell(), { wrapper: createQueryWrapper() })
    expect(result.current.activeMenu?.id).toBe("inbox")
  })

  it("patches chat and approvals badges, falls back unread notification count, and triggers signOut/markAll", () => {
    const { result } = renderHook(() => useAppShell(), { wrapper: createQueryWrapper() })

    expect(result.current.bootstrap?.user.name).toBe("Ada")
    expect(result.current.bootstrap?.modules[0].badgeCount).toBe(5)
    expect(result.current.bootstrap?.modules[1].badgeCount).toBe(4)
    expect(result.current.bootstrap?.modules[1].sections[0].items[0].badgeCount).toBe(4)
    expect(result.current.unreadNotificationsCount).toBe(1)
    expect(result.current.activeModule?.id).toBe("approvals")
    expect(result.current.activeMenu?.id).toBe("inbox")

    act(() => {
      result.current.setMobileProfileOpen(true)
    })
    expect(result.current.isMobileProfileOpen).toBe(true)

    act(() => {
      result.current.handleMarkAllRead()
      result.current.handleSignOut()
    })
    expect(markAllMutateMock).toHaveBeenCalledTimes(1)
    expect(result.current.isMobileProfileOpen).toBe(false)
    expect(signOutMock).toHaveBeenCalledTimes(1)
  })

  it("handles missing bootstrap gracefully and prefers explicit unread count query data", () => {
    useShellBootstrapQueryMock.mockReturnValue({ isLoading: true, data: undefined })
    useUnreadCountQueryMock.mockReturnValue({ data: 9 })
    useMyChannelsQueryMock.mockReturnValue({ data: [] })
    useAwaitingApprovalCountQueryMock.mockReturnValue({ data: 0 })
    useLocationMock.mockReturnValue({ pathname: "/notifications" })

    const { result } = renderHook(() => useAppShell(), { wrapper: createQueryWrapper() })

    expect(result.current.bootstrap).toBeUndefined()
    expect(result.current.isLoadingBootstrap).toBe(true)
    expect(result.current.isNotificationsPage).toBe(true)
    expect(result.current.unreadNotificationsCount).toBe(9)
    expect(result.current.railModules).toEqual([])
    expect(result.current.mobileDockModules).toEqual([])
  })
})
