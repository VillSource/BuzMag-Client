// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/shell/routes/shell-route-pages", () => ({
  ModuleIndexPage: () => <div data-testid="module-index-page">ModuleIndexPage</div>,
}))

import { Route } from "./index"

afterEach(() => {
  cleanup()
})

describe("/$moduleId/ route", () => {
  it("wires ModuleIndexPage as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("module-index-page")).toBeInTheDocument()
  })
})
