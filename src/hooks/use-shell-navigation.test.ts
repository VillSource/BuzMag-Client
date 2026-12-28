// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, NotificationItem, ShellBootstrapData } from "@/adapters/types"
import type { ShellChromeContextValue } from "@/components/shell/shell-chrome-context"

const {
  navigateMock,
  historyPushMock,
  historyReplaceMock,
  markReadMutateMock,
  isOverlayEntryMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  historyPushMock: vi.fn(),
  historyReplaceMock: vi.fn(),
  markReadMutateMock: vi.fn(),
  isOverlayEntryMock: vi.fn(() => false),
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
  useRouter: () => ({
    history: {
      push: historyPushMock,
      replace: historyReplaceMock,
    },
  }),
}))

vi.mock("@/hooks/use-mobile-back-gesture", () => ({
  isShellOverlayHistoryEntry: isOverlayEntryMock,
}))

vi.mock("@/hooks/use-shell-queries", () => ({
  useMarkNotificationReadMutation: () => ({
    mutate: markReadMutateMock,
  }),
}))

import { useShellNavigation } from "@/hooks/use-shell-navigation"

function createModule(overrides: Partial<ModuleConfig> = {}): ModuleConfig {
  return {
    id: "people",
    name: "People",
    shortName: "People",
    iconName: "users",
    defaultMenuId: "roster",
    sections: [
      {
        id: "main",
        label: "Main",
        items: [
          { id: "roster", label: "Roster", iconName: "list" },
          { id: "leaves", label: "Leaves", iconName: "calendar" },
        ],
      },
    ],
    ...overrides,
  } as ModuleConfig
}

function createChrome(): ShellChromeContextValue {
  return {
    isSecondaryNavCollapsed: true,
    setSecondaryNavCollapsed: vi.fn(),
    setDesktopNotificationsOpen: vi.fn(),
  } as unknown as ShellChromeContextValue
}

describe("useShellNavigation", () => {
  const peopleMod = createModule()
  const chatMod = createModule({
    id: "chat",
    name: "Chat",
    fullWorkspace: true,
    defaultMenuId: "inbox",
    sections: [
      {
        id: "main",
        label: "Main",
        items: [{ id: "inbox", label: "Inbox", iconName: "message-square" }],
      },
    ],
  })
  const bootstrap = {
    defaultModuleId: "chat",
    modules: [peopleMod, chatMod],
  } as ShellBootstrapData

  beforeEach(() => {
    navigateMock.mockReset()
    historyPushMock.mockReset()
    historyReplaceMock.mockReset()
    markReadMutateMock.mockReset()
    isOverlayEntryMock.mockReset().mockReturnValue(false)
  })

  afterEach(() => {
    cleanup()
  })

  it("navigates to module default/menu paths and expands collapsed secondary nav for non-full workspaces", () => {
    const chrome = createChrome()
    const toggleTheme = vi.fn()
    const { result } = renderHook(() =>
      useShellNavigation({ bootstrap, activeModule: peopleMod, chrome, toggleTheme })
    )

    act(() => {
      result.current.handleSelectModule(peopleMod)
      result.current.handleSelectMenu(peopleMod, "leaves")
      result.current.handleSelectActiveModuleMenu("leaves")
      result.current.handleBrandClick()
      result.current.handleSelectModuleRoot()
    })

    expect(chrome.setSecondaryNavCollapsed).toHaveBeenCalledWith(false)
    expect(navigateMock).toHaveBeenNthCalledWith(1, { to: "/people/roster", replace: false })
    expect(navigateMock).toHaveBeenNthCalledWith(2, { to: "/people/leaves", replace: false })
    expect(navigateMock).toHaveBeenNthCalledWith(3, { to: "/people/leaves" })
    expect(navigateMock).toHaveBeenNthCalledWith(4, { to: "/chat/inbox" })
    expect(navigateMock).toHaveBeenNthCalledWith(5, { to: "/people/roster" })
  })

  it("marks unread notifications read, rejects unsafe protocol-relative links, and pushes/replaces history", () => {
    const chrome = createChrome()
    const { result } = renderHook(() =>
      useShellNavigation({ bootstrap, activeModule: peopleMod, chrome, toggleTheme: vi.fn() })
    )

    const unread: NotificationItem = {
      id: "n-1",
      read: false,
      link: "/people/leaves",
    } as NotificationItem

    act(() => {
      result.current.handleSelectNotification(unread)
    })
    expect(markReadMutateMock).toHaveBeenCalledWith("n-1")
    expect(chrome.setDesktopNotificationsOpen).toHaveBeenCalledWith(false)
    expect(historyPushMock).toHaveBeenCalledWith("/people/leaves")

    isOverlayEntryMock.mockReturnValue(true)
    const unsafe: NotificationItem = {
      id: "n-2",
      read: true,
      link: "//evil.example/phish",
      moduleId: "people",
      menuId: "roster",
    } as NotificationItem

    act(() => {
      result.current.handleSelectNotification(unsafe)
    })
    expect(markReadMutateMock).toHaveBeenCalledTimes(1)
    expect(historyReplaceMock).toHaveBeenCalledWith("/people/roster")
  })

  it("dispatches search actions and overlay navigation", () => {
    const chrome = createChrome()
    const toggleTheme = vi.fn()
    const { result } = renderHook(() => useShellNavigation({ bootstrap, chrome, toggleTheme }))

    act(() => {
      result.current.handleSelectSearchAction({
        id: "theme",
        label: "Toggle theme",
        actionType: "toggle-theme",
      } as never)
      result.current.handleSelectSearchAction({
        id: "notif",
        label: "Notifications",
        actionType: "open-notifications",
      } as never)
      result.current.handleSelectSearchAction({
        id: "go",
        label: "Go files",
        actionType: "navigate",
        targetPath: "/files",
      } as never)
      result.current.handleNavigateOverlayPath("/profile")
      result.current.handleSelectModuleRoot()
    })

    expect(toggleTheme).toHaveBeenCalledTimes(1)
    expect(chrome.setDesktopNotificationsOpen).toHaveBeenCalledWith(true)
    expect(navigateMock).toHaveBeenNthCalledWith(1, { to: "/files", replace: false })
    expect(navigateMock).toHaveBeenNthCalledWith(2, { to: "/profile", replace: false })
    expect(navigateMock).toHaveBeenNthCalledWith(3, { to: "/chat/inbox" })
  })
})
