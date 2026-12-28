// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  LeaveRequestsRoute: () => <div data-testid="leave-requests-route">LeaveRequestsRoute</div>,
}))

import { Route } from "./index"

type RouteComp = ComponentType & { preload?: () => Promise<void> }

function parseSearch(search: Record<string, unknown>) {
  const validator = Route.options.validateSearch as
    | ((input: Record<string, unknown>) => Record<string, unknown>)
    | undefined
  expect(validator).toBeDefined()
  return validator?.(search)
}

afterEach(() => {
  cleanup()
})

describe("/people/leave-requests/ route", () => {
  it("wires LeaveRequestsRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("leave-requests-route")).toBeInTheDocument()
  })

  it("accepts valid employeeId and status strings", () => {
    expect(parseSearch({ employeeId: "emp-1", status: "PENDING" })).toEqual({
      employeeId: "emp-1",
      status: "PENDING",
    })
  })

  it("drops missing and wrong-typed search params", () => {
    expect(parseSearch({})).toEqual({ employeeId: undefined, status: undefined })
    expect(parseSearch({ employeeId: 42, status: true })).toEqual({
      employeeId: undefined,
      status: undefined,
    })
  })

  it("rejects empty and whitespace-only employeeId and status strings", () => {
    expect(parseSearch({ employeeId: "", status: "" })).toEqual({
      employeeId: undefined,
      status: undefined,
    })
    expect(parseSearch({ employeeId: "   ", status: "\t\n" })).toEqual({
      employeeId: undefined,
      status: undefined,
    })
  })

  it("trims surrounding whitespace on employeeId and status", () => {
    expect(parseSearch({ employeeId: "  emp-1  ", status: "  APPROVED  " })).toEqual({
      employeeId: "emp-1",
      status: "APPROVED",
    })
  })
})
