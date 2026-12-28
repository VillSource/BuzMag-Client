// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, ShellBootstrapData } from "@/adapters/types"
import {
  IndexRedirectPage,
  ModuleIndexPage,
  ModuleMenuPage,
  NotificationsRouteRedirect,
} from "@/components/shell/routes/shell-route-pages"

const navigateMock = vi.fn()
const useParamsMock = vi.fn<() => Record<string, string>>()
const useLocationMock = vi.fn<() => { pathname: string }>()
const setDesktopNotificationsOpenMock = vi.fn()
const useShellBootstrapQueryMock = vi.fn<{
  (): { data: ShellBootstrapData | undefined; isLoading: boolean }
}>()

vi.mock("@tanstack/react-router", () => ({
  Outlet: () => <div>Outlet content</div>,
  useNavigate: () => navigateMock,
  useParams: () => useParamsMock(),
  useLocation: () => useLocationMock(),
}))

vi.mock("@/components/realtime/app-realtime-bridge", () => ({
  AppRealtimeBridge: () => null,
}))

vi.mock("@/components/shell/shell-chrome-context", () => ({
  useShellChrome: () => ({
    setDesktopNotificationsOpen: setDesktopNotificationsOpenMock,
  }),
}))

vi.mock("@/hooks/use-shell-queries", () => ({
  useShellBootstrapQuery: () => useShellBootstrapQueryMock(),
}))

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

const chatModule: ModuleConfig = {
  id: "chat",
  name: "Chat",
  icon: "message-square",
  category: "pinned",
  fullWorkspace: true,
  routePath: "/chat",
  sections: [],
}

const bootstrap: ShellBootstrapData = {
  tenant: {
    id: "acme",
    name: "Acme Corp",
    brandInitial: "A",
    authorizedModulesCount: 2,
  },
  user: {
    id: "u1",
    name: "Ada Lovelace",
    email: "ada@acme.test",
    initials: "AL",
    role: "Admin",
  },
  defaultModuleId: "crm",
  modules: [crmModule, chatModule],
  quickActions: [],
}

beforeEach(() => {
  navigateMock.mockReset()
  useParamsMock.mockReset()
  useLocationMock.mockReset()
  setDesktopNotificationsOpenMock.mockReset()
  useShellBootstrapQueryMock.mockReset()
  useLocationMock.mockReturnValue({ pathname: "/" })
  useParamsMock.mockReturnValue({})
})

afterEach(() => {
  cleanup()
})

describe("shell-route-pages", () => {
  it("IndexRedirectPage redirects to default module path when bootstrap is loaded", () => {
    useShellBootstrapQueryMock.mockReturnValue({
      data: bootstrap,
      isLoading: false,
    })

    render(<IndexRedirectPage />)
    expect(screen.getByText("Opening default workspace...")).toBeInTheDocument()
    expect(navigateMock).toHaveBeenCalledWith({
      to: "/crm/leads",
      replace: true,
    })
  })

  it("NotificationsRouteRedirect opens notifications drawer and redirects to default module", () => {
    useShellBootstrapQueryMock.mockReturnValue({
      data: bootstrap,
      isLoading: false,
    })

    render(<NotificationsRouteRedirect />)
    expect(screen.getByText("Opening notifications...")).toBeInTheDocument()
    expect(setDesktopNotificationsOpenMock).toHaveBeenCalledWith(true)
    expect(navigateMock).toHaveBeenCalledWith({
      to: "/crm/leads",
      replace: true,
    })
  })

  it("ModuleIndexPage shows loading, not found, redirects standard module, and renders fullWorkspace placeholder", () => {
    useParamsMock.mockReturnValue({ moduleId: "crm" })
    useLocationMock.mockReturnValue({ pathname: "/crm" })
    useShellBootstrapQueryMock.mockReturnValue({
      data: undefined,
      isLoading: true,
    })

    const { rerender } = render(<ModuleIndexPage />)
    expect(screen.getByText("Loading module...")).toBeInTheDocument()

    useShellBootstrapQueryMock.mockReturnValue({
      data: bootstrap,
      isLoading: false,
    })
    useParamsMock.mockReturnValue({ moduleId: "unknown" })
    rerender(<ModuleIndexPage />)
    expect(screen.getByText("Module not found")).toBeInTheDocument()

    useParamsMock.mockReturnValue({ moduleId: "crm" })
    rerender(<ModuleIndexPage />)
    expect(navigateMock).toHaveBeenCalledWith({
      to: "/crm/leads",
      replace: true,
    })

    useParamsMock.mockReturnValue({ moduleId: "chat" })
    useLocationMock.mockReturnValue({ pathname: "/chat" })
    rerender(<ModuleIndexPage />)
    expect(screen.getByRole("heading", { name: "Chat" })).toBeInTheDocument()
  })

  it("ModuleMenuPage shows loading, not found for missing module, and placeholder for valid menu", () => {
    useParamsMock.mockReturnValue({ moduleId: "crm", menuId: "leads" })
    useLocationMock.mockReturnValue({ pathname: "/crm/leads" })
    useShellBootstrapQueryMock.mockReturnValue({
      data: undefined,
      isLoading: true,
    })

    const { rerender } = render(<ModuleMenuPage />)
    expect(screen.getByText("Loading view...")).toBeInTheDocument()

    useShellBootstrapQueryMock.mockReturnValue({
      data: bootstrap,
      isLoading: false,
    })
    useParamsMock.mockReturnValue({ moduleId: "missing", menuId: "leads" })
    rerender(<ModuleMenuPage />)
    expect(screen.getByText("Workspace not found")).toBeInTheDocument()

    useParamsMock.mockReturnValue({ moduleId: "crm", menuId: "leads" })
    rerender(<ModuleMenuPage />)
    expect(screen.getByRole("heading", { name: "CRM — Leads" })).toBeInTheDocument()
  })
})
