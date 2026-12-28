// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  PeopleLayoutRoute: () => <div data-testid="people-layout-route">PeopleLayoutRoute</div>,
}))

import { Route } from "./route"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/people layout route", () => {
  it("wires PeopleLayoutRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("people-layout-route")).toBeInTheDocument()
  })
})
