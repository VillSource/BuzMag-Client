// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  OrganizationLayoutRoute: () => (
    <div data-testid="organization-layout-route">OrganizationLayoutRoute</div>
  ),
}))

import { Route } from "./route"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/organization layout route", () => {
  it("wires OrganizationLayoutRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("organization-layout-route")).toBeInTheDocument()
  })
})
