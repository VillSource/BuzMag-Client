// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/shell/routes/shell-route-pages", () => ({
  ModuleMenuPage: () => <div data-testid="module-menu-page">ModuleMenuPage</div>,
}))

import { Route } from "./$menuId"

afterEach(() => {
  cleanup()
})

describe("/$moduleId/$menuId route", () => {
  it("wires ModuleMenuPage as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("module-menu-page")).toBeInTheDocument()
  })
})
