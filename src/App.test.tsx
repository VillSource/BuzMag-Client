// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mockRealtimeStop = vi.hoisted(() => vi.fn<() => Promise<void>>())
const mockRouterReplace = vi.hoisted(() => vi.fn<(to: string) => void>())
const capturedRouterConfig = vi.hoisted(() => ({
  calls: 0,
  config: undefined as
    | {
        defaultPreload: string
        defaultPendingMs: number
        defaultPendingMinMs: number
        defaultPendingComponent: () => ReactNode
      }
    | undefined,
}))
const mockCreateRouter = vi.hoisted(() =>
  vi.fn((config: unknown) => {
    capturedRouterConfig.calls += 1
    capturedRouterConfig.config = config as {
      defaultPreload: string
      defaultPendingMs: number
      defaultPendingMinMs: number
      defaultPendingComponent: () => ReactNode
    }
    return {
      history: { replace: mockRouterReplace },
    }
  })
)
const capturedAuthProps = vi.hoisted(() => ({
  onCallbackNavigate: undefined as ((returnTo: string) => void) | undefined,
  onSignedOut: undefined as (() => void) | undefined,
}))

vi.mock("@tanstack/react-router", () => ({
  createRouter: mockCreateRouter,
  RouterProvider: () => <div data-testid="router-provider">Router Active</div>,
}))

vi.mock("@/routeTree.gen", () => ({
  routeTree: {},
}))

vi.mock("@/lib/realtime", () => ({
  realtimeHubClient: {
    stop: mockRealtimeStop,
  },
}))

vi.mock("@/components/theme-provider", () => ({
  ThemeProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="theme-provider">{children}</div>
  ),
}))

vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="tooltip-provider">{children}</div>
  ),
}))

vi.mock("@/components/ui/toast", () => ({
  Toaster: ({ children }: { children: ReactNode }) => <div data-testid="toaster">{children}</div>,
}))

vi.mock("@/components/auth/auth-provider", () => ({
  AuthProvider: ({
    children,
    onCallbackNavigate,
    onSignedOut,
  }: {
    children: ReactNode
    onCallbackNavigate?: (returnTo: string) => void
    onSignedOut?: () => void
  }) => {
    capturedAuthProps.onCallbackNavigate = onCallbackNavigate
    capturedAuthProps.onSignedOut = onSignedOut
    return <div data-testid="auth-provider">{children}</div>
  },
}))

vi.mock("@/components/auth/auth-gate", () => ({
  AuthGate: ({ children }: { children: ReactNode }) => (
    <div data-testid="auth-gate">{children}</div>
  ),
}))

vi.mock("@/components/realtime/realtime-provider", () => ({
  RealtimeProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="realtime-provider">{children}</div>
  ),
}))

vi.mock("@/components/shell/workspace-loading-view", () => ({
  WorkspaceLoadingView: ({ label }: { label: string }) => (
    <div data-testid="loading-view">{label}</div>
  ),
}))

import App, { App as NamedApp } from "@/App"

describe("App", () => {
  beforeEach(() => {
    mockRealtimeStop.mockReset()
    mockRealtimeStop.mockResolvedValue(undefined)
    mockRouterReplace.mockReset()
    capturedAuthProps.onCallbackNavigate = undefined
    capturedAuthProps.onSignedOut = undefined
  })

  afterEach(() => {
    cleanup()
  })

  it("exports the same component as both named and default export", () => {
    expect(NamedApp).toBe(App)
  })

  it("renders the full provider stack wrapping RouterProvider", () => {
    render(<App />)

    expect(screen.getByTestId("theme-provider")).toBeInTheDocument()
    expect(screen.getByTestId("tooltip-provider")).toBeInTheDocument()
    expect(screen.getByTestId("toaster")).toBeInTheDocument()
    expect(screen.getByTestId("auth-provider")).toBeInTheDocument()
    expect(screen.getByTestId("auth-gate")).toBeInTheDocument()
    expect(screen.getByTestId("realtime-provider")).toBeInTheDocument()
    expect(screen.getByTestId("router-provider")).toBeInTheDocument()
  })

  it("wires AuthProvider onCallbackNavigate to router.history.replace", () => {
    render(<App />)

    expect(capturedAuthProps.onCallbackNavigate).toBeDefined()
    capturedAuthProps.onCallbackNavigate?.("/workflows/definitions")

    expect(mockRouterReplace).toHaveBeenCalledWith("/workflows/definitions")
  })

  it("wires AuthProvider onSignedOut to stop the realtime hub client", () => {
    render(<App />)

    expect(capturedAuthProps.onSignedOut).toBeDefined()
    capturedAuthProps.onSignedOut?.()

    expect(mockRealtimeStop).toHaveBeenCalledTimes(1)
  })

  it("configures router with default preload and pending component", () => {
    expect(capturedRouterConfig.calls).toBe(1)
    const config = capturedRouterConfig.config
    expect(config).toBeDefined()
    expect(config?.defaultPreload).toBe("intent")
    expect(config?.defaultPendingMs).toBe(120)
    expect(config?.defaultPendingMinMs).toBe(180)

    if (config) {
      render(config.defaultPendingComponent())
    }
    expect(screen.getByTestId("loading-view")).toHaveTextContent("Loading view...")
  })
})
