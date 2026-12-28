// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/approvals/routes/approval-route-pages", () => ({
  ApprovalsLayoutRoute: () => <div data-testid="approvals-layout-route">ApprovalsLayoutRoute</div>,
}))

import { Route } from "./route"

afterEach(() => {
  cleanup()
})

describe("/approvals layout route", () => {
  it("wires ApprovalsLayoutRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("approvals-layout-route")).toBeInTheDocument()
  })
})
