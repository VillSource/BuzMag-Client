// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  WorkersRoute: () => <div data-testid="workers-route">WorkersRoute</div>,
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

describe("/people/workers/ route", () => {
  it("wires WorkersRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("workers-route")).toBeInTheDocument()
  })

  it("trims and returns valid hirePersonRefId", () => {
    expect(parseSearch({ hirePersonRefId: "  per-7  " })).toEqual({
      hirePersonRefId: "per-7",
    })
  })

  it("returns empty object for missing, empty, whitespace, or wrong-typed hirePersonRefId", () => {
    expect(parseSearch({})).toEqual({})
    expect(parseSearch({ hirePersonRefId: "" })).toEqual({})
    expect(parseSearch({ hirePersonRefId: "   \n " })).toEqual({})
    expect(parseSearch({ hirePersonRefId: 77 })).toEqual({})
    expect(parseSearch({ hirePersonRefId: null, extra: "drop" })).toEqual({})
  })
})
