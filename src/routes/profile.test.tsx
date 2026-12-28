// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/profile/routes/profile-route-page", () => ({
  ProfileRoutePage: () => <div data-testid="profile-route-page">ProfileRoutePage</div>,
}))

import { Route } from "./profile"

afterEach(() => {
  cleanup()
})

describe("/profile route", () => {
  it("wires ProfileRoutePage as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("profile-route-page")).toBeInTheDocument()
  })
})
