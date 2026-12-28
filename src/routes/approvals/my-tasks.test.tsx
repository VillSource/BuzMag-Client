// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/approvals/routes/approval-route-pages", () => ({
  MyTasksRoutePage: () => <div data-testid="my-tasks-route-page">MyTasksRoutePage</div>,
}))

import { Route } from "./my-tasks"

afterEach(() => {
  cleanup()
})

describe("/approvals/my-tasks route", () => {
  it("wires MyTasksRoutePage as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("my-tasks-route-page")).toBeInTheDocument()
  })
})
