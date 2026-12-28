// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  RosterRoute: () => <div data-testid="roster-route">RosterRoute</div>,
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

describe("/people/roster/ route", () => {
  it("wires RosterRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("roster-route")).toBeInTheDocument()
  })

  it("accepts valid employeeId string", () => {
    expect(parseSearch({ employeeId: "emp-9" })).toEqual({ employeeId: "emp-9" })
  })

  it("drops missing and wrong-typed employeeId values", () => {
    expect(parseSearch({})).toEqual({ employeeId: undefined })
    expect(parseSearch({ employeeId: 99 })).toEqual({ employeeId: undefined })
    expect(parseSearch({ employeeId: null })).toEqual({ employeeId: undefined })
  })

  it("rejects empty and whitespace-only employeeId strings", () => {
    expect(parseSearch({ employeeId: "" }).employeeId).toBeUndefined()
    expect(parseSearch({ employeeId: "   " }).employeeId).toBeUndefined()
  })

  it("trims surrounding whitespace on employeeId", () => {
    expect(parseSearch({ employeeId: "  emp-9  " }).employeeId).toBe("emp-9")
  })
})
