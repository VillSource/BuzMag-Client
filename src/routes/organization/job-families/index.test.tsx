// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  JobFamiliesRoute: () => <div data-testid="job-families-route">JobFamiliesRoute</div>,
}))

import { Route } from "./index"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/organization/job-families/ route", () => {
  it("wires JobFamiliesRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("job-families-route")).toBeInTheDocument()
  })
})
