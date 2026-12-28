// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/workflows/routes/workflow-route-pages", () => ({
  WorkflowInstanceExecutionRoute: () => (
    <div data-testid="workflow-instance-execution-route">WorkflowInstanceExecutionRoute</div>
  ),
}))

import { Route } from "./$instanceId"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

afterEach(() => {
  cleanup()
})

describe("/workflows/running/$instanceId route", () => {
  it("wires WorkflowInstanceExecutionRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("workflow-instance-execution-route")).toBeInTheDocument()
  })
})
