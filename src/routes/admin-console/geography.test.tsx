// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/admin-console/routes/admin-route-pages", () => ({
  AdminGeographyRoute: () => <div data-testid="admin-geography-route">AdminGeographyRoute</div>,
}))

import { Route } from "./geography"

afterEach(() => {
  cleanup()
})

describe("/admin-console/geography route", () => {
  it("wires AdminGeographyRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("admin-geography-route")).toBeInTheDocument()
  })
})
