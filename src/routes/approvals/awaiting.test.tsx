// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/approvals/routes/approval-route-pages", () => ({
  AwaitingTasksRoutePage: () => (
    <div data-testid="awaiting-tasks-route-page">AwaitingTasksRoutePage</div>
  ),
}))

import { Route } from "./awaiting"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/approvals/awaiting route", () => {
  it("wires AwaitingTasksRoutePage as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("awaiting-tasks-route-page")).toBeInTheDocument()
  })
})
