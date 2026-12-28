// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  LegalEntityDetailRoute: () => (
    <div data-testid="legal-entity-detail-route">LegalEntityDetailRoute</div>
  ),
}))

import { Route } from "./$refId"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/organization/legal-entities/$refId route", () => {
  it("wires LegalEntityDetailRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("legal-entity-detail-route")).toBeInTheDocument()
  })
})
