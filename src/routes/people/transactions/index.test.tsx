// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/people/routes/people-route-pages", () => ({
  TransactionsRoute: () => <div data-testid="transactions-route">TransactionsRoute</div>,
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

describe("/people/transactions/ route", () => {
  it("wires TransactionsRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("transactions-route")).toBeInTheDocument()
  })

  it("trims and returns valid personRefId and workRelationshipRefId", () => {
    expect(
      parseSearch({
        personRefId: "  per-1  ",
        workRelationshipRefId: "  wr-2  ",
      })
    ).toEqual({
      personRefId: "per-1",
      workRelationshipRefId: "wr-2",
    })
  })

  it("drops missing, empty, whitespace-only, and wrong-typed values", () => {
    expect(parseSearch({})).toEqual({
      personRefId: undefined,
      workRelationshipRefId: undefined,
    })
    expect(parseSearch({ personRefId: "", workRelationshipRefId: "   \t  " })).toEqual({
      personRefId: undefined,
      workRelationshipRefId: undefined,
    })
    expect(parseSearch({ personRefId: 123, workRelationshipRefId: null })).toEqual({
      personRefId: undefined,
      workRelationshipRefId: undefined,
    })
  })
})
