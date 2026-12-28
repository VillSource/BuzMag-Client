// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  PersonDetailRoute: () => <div data-testid="person-detail-route">PersonDetailRoute</div>,
}))

import { Route } from "./$refId"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/people/persons/$refId route", () => {
  it("wires PersonDetailRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("person-detail-route")).toBeInTheDocument()
  })
})
