// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  LeaveBalancesRoute: () => <div data-testid="leave-balances-route">LeaveBalancesRoute</div>,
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

describe("/people/leave-balances/ route", () => {
  it("wires LeaveBalancesRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("leave-balances-route")).toBeInTheDocument()
  })

  it("accepts valid employeeId and integer positive year", () => {
    expect(parseSearch({ employeeId: "emp-1", year: 2026 })).toEqual({
      employeeId: "emp-1",
      year: 2026,
    })
  })

  it("drops missing and wrong-typed search params", () => {
    expect(parseSearch({})).toEqual({ employeeId: undefined, year: undefined })
    expect(parseSearch({ employeeId: 123, year: "2026" })).toEqual({
      employeeId: undefined,
      year: undefined,
    })
  })

  it("rejects empty and whitespace-only employeeId strings", () => {
    expect(parseSearch({ employeeId: "" }).employeeId).toBeUndefined()
    expect(parseSearch({ employeeId: "   " }).employeeId).toBeUndefined()
  })

  it("trims surrounding whitespace on employeeId", () => {
    expect(parseSearch({ employeeId: "  emp-1  " }).employeeId).toBe("emp-1")
  })

  it("rejects NaN, Infinity, zero, negative, and fractional year values", () => {
    expect(parseSearch({ year: Number.NaN }).year).toBeUndefined()
    expect(parseSearch({ year: Number.POSITIVE_INFINITY }).year).toBeUndefined()
    expect(parseSearch({ year: Number.NEGATIVE_INFINITY }).year).toBeUndefined()
    expect(parseSearch({ year: 0 }).year).toBeUndefined()
    expect(parseSearch({ year: -2026 }).year).toBeUndefined()
    expect(parseSearch({ year: 2026.5 }).year).toBeUndefined()
  })
})
