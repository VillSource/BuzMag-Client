// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { AppSplashScreen } from "@/components/shell/app-splash-screen"
import { createQueryWrapper } from "@/test/utils"

afterEach(() => {
  cleanup()
})

describe("AppSplashScreen", () => {
  it("renders default title, subtitle, progress, and status text when visible", () => {
    render(<AppSplashScreen visible={true} progress={42} statusText="Loading workspace..." />, {
      wrapper: createQueryWrapper(),
    })

    const statuses = screen.getAllByRole("status")
    expect(statuses[0]).toHaveAttribute("aria-busy", "true")
    expect(statuses[0]).toHaveAttribute("aria-live", "polite")
    expect(statuses[0]).toHaveClass("opacity-100")

    expect(screen.getByRole("heading", { name: "BuzMag" })).toBeInTheDocument()
    expect(screen.getByText("Modular Workspace Shell")).toBeInTheDocument()
    expect(screen.getByText("Loading workspace...")).toBeInTheDocument()
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "42")
  })

  it("renders custom title and subtitle and hides pointer events when not visible", () => {
    render(
      <AppSplashScreen
        visible={false}
        progress={100}
        statusText="Ready"
        tenantId="acme"
        title="Acme Corp"
        subtitle="12 authorized modules"
      />,
      { wrapper: createQueryWrapper() }
    )

    const statuses = screen.getAllByRole("status")
    expect(statuses[0]).toHaveAttribute("aria-busy", "false")
    expect(statuses[0]).toHaveClass("pointer-events-none", "opacity-0")

    expect(screen.getByRole("heading", { name: "Acme Corp" })).toBeInTheDocument()
    expect(screen.getByText("12 authorized modules")).toBeInTheDocument()
    expect(screen.getByText("Ready")).toBeInTheDocument()
  })
})
