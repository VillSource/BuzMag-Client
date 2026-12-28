// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  PositionsRoute: () => <div data-testid="positions-route">PositionsRoute</div>,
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

describe("/organization/positions/ route", () => {
  it("wires PositionsRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("positions-route")).toBeInTheDocument()
  })

  it("accepts valid tab enum values", () => {
    expect(parseSearch({ tab: "directory" })).toEqual({ tab: "directory" })
    expect(parseSearch({ tab: "vacancies" })).toEqual({ tab: "vacancies" })
  })

  it("drops missing, empty, invalid, and wrong-typed tab values", () => {
    expect(parseSearch({})).toEqual({})
    expect(parseSearch({ tab: "" })).toEqual({})
    expect(parseSearch({ tab: "   " })).toEqual({})
    expect(parseSearch({ tab: "all" })).toEqual({})
    expect(parseSearch({ tab: 42 })).toEqual({})
    expect(parseSearch({ tab: null, extra: "drop" })).toEqual({})
  })
})
