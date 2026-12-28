// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, ShellBootstrapData } from "@/adapters/types"
import { AppShellContainer } from "@/components/shell/containers/app-shell-container"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { AppShellState } from "@/hooks/use-app-shell"
import { createQueryWrapper } from "@/test/utils"

const useAppShellMock = vi.fn<() => AppShellState>()

vi.mock("@/hooks/use-app-shell", () => ({
  useAppShell: () => useAppShellMock(),
}))

vi.mock("@/hooks/use-mobile-back-gesture", () => ({
  useMobileBackGesture: () => ({
    markNavigatingAway: vi.fn(),
  }),
}))

afterEach(() => {
  cleanup()
  useAppShellMock.mockReset()
})

const crmModule: ModuleConfig = {
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [
    {
      id: "sales",
      label: "Sales",
      items: [{ id: "leads", label: "Leads" }],
    },
  ],
}

const bootstrap: ShellBootstrapData = {
  tenant: {
    id: "acme",
    name: "Acme Corp",
    brandInitial: "A",
    authorizedModulesCount: 1,
  },
  user: {
    id: "u1",
    name: "Ada Lovelace",
    email: "ada@acme.test",
    initials: "AL",
    role: "Admin",
  },
  defaultModuleId: "crm",
  modules: [crmModule],
  quickActions: [],
}

function makeShellState(overrides: Partial<AppShellState> = {}): AppShellState {
  return {
    isMobile: false,
    theme: "light",
    toggleTheme: vi.fn(),
    isLoadingBootstrap: false,
    bootstrap,
    chrome: {
      isSecondaryNavCollapsed: false,
      setSecondaryNavCollapsed: vi.fn(),
      toggleSecondaryNav: vi.fn(),
      isCommandOpen: false,
      setCommandOpen: vi.fn(),
      isDesktopNotificationsOpen: false,
      setDesktopNotificationsOpen: vi.fn(),
      isMobileImmersive: false,
      setMobileImmersive: vi.fn(),
    },
    isMobileProfileOpen: false,
    setMobileProfileOpen: vi.fn(),
    notifications: [],
    unreadNotificationsCount: 0,
    activeModule: crmModule,
    activeSection: crmModule.sections[0],
    activeMenu: crmModule.sections[0].items[0],
    isNotificationsPage: false,
    railModules: [crmModule],
    mobileDockModules: [crmModule],
    layout: {
      showTopBar: true,
      showExpandSecondaryNav: false,
      showMobileTabs: false,
      showSingleMobileTab: false,
      showDesktopSecondaryNav: true,
      showMobileChrome: false,
    },
    navLoading: {
      isLoading: false,
      barVisible: false,
      progress: 0,
    },
    splash: {
      mounted: false,
      visible: false,
      progress: 0,
      statusText: "Loading...",
    },
    handleSelectModule: vi.fn(),
    handleSelectModuleRoot: vi.fn(),
    handleSelectActiveModuleMenu: vi.fn(),
    handleSelectMenu: vi.fn(),
    handleBrandClick: vi.fn(),
    handleNavigateOverlayPath: vi.fn(),
    handleSelectNotification: vi.fn(),
    handleMarkAllRead: vi.fn(),
    handleSelectSearchAction: vi.fn(),
    handleSignOut: vi.fn(),
    ...overrides,
  }
}

describe("AppShellContainer", () => {
  it("renders splash screen when bootstrap is loading or missing", () => {
    useAppShellMock.mockReturnValue(
      makeShellState({
        isLoadingBootstrap: true,
        bootstrap: undefined,
        splash: {
          mounted: true,
          visible: true,
          progress: 30,
          statusText: "Booting shell...",
        },
      })
    )

    render(
      <TooltipProvider>
        <AppShellContainer>
          <div>Child content</div>
        </AppShellContainer>
      </TooltipProvider>,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.getAllByRole("status").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("Booting shell...")).toBeInTheDocument()
    expect(screen.queryByText("Child content")).not.toBeInTheDocument()
  })

  it("renders desktop rail, secondary nav, top bar, and main content on desktop", () => {
    useAppShellMock.mockReturnValue(makeShellState())

    render(
      <TooltipProvider>
        <AppShellContainer>
          <div>Workspace Body</div>
        </AppShellContainer>
      </TooltipProvider>,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.getByLabelText("Primary modules")).toBeInTheDocument()
    expect(screen.getByLabelText("CRM navigation")).toBeInTheDocument()
    expect(screen.getByText("Workspace Body")).toBeInTheDocument()
    expect(screen.queryByLabelText("Mobile module dock")).not.toBeInTheDocument()
  })

  it("renders mobile bottom dock and hides desktop rail on mobile", () => {
    useAppShellMock.mockReturnValue(
      makeShellState({
        isMobile: true,
        layout: {
          showTopBar: true,
          showExpandSecondaryNav: false,
          showMobileTabs: false,
          showSingleMobileTab: false,
          showDesktopSecondaryNav: false,
          showMobileChrome: true,
        },
      })
    )

    render(
      <TooltipProvider>
        <AppShellContainer>
          <div>Mobile Body</div>
        </AppShellContainer>
      </TooltipProvider>,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.queryByLabelText("Primary modules")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Mobile module dock")).toBeInTheDocument()
    expect(screen.getByText("Mobile Body")).toBeInTheDocument()
  })
})
