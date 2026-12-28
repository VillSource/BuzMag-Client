// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/admin-console/routes/admin-route-pages", () => ({
  AdminCurrenciesRoute: () => <div data-testid="admin-currencies-route">AdminCurrenciesRoute</div>,
}))

import { Route } from "./currencies"

afterEach(() => {
  cleanup()
})

describe("/admin-console/currencies route", () => {
  it("wires AdminCurrenciesRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("admin-currencies-route")).toBeInTheDocument()
  })
})
