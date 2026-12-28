// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/admin-console/routes/admin-route-pages", () => ({
  AdminRolesRoute: () => <div data-testid="admin-roles-route">AdminRolesRoute</div>,
}))

import { Route } from "./roles"

afterEach(() => {
  cleanup()
})

describe("/admin-console/roles route", () => {
  it("wires AdminRolesRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("admin-roles-route")).toBeInTheDocument()
  })
})
