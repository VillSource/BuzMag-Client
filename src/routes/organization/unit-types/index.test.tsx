// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  UnitTypesRoute: () => <div data-testid="unit-types-route">UnitTypesRoute</div>,
}))

import { Route } from "./index"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/organization/unit-types/ route", () => {
  it("wires UnitTypesRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("unit-types-route")).toBeInTheDocument()
  })
})
