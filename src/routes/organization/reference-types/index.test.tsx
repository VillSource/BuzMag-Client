// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  ReferenceTypesRoute: () => <div data-testid="reference-types-route">ReferenceTypesRoute</div>,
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

describe("/organization/reference-types/ route", () => {
  it("wires ReferenceTypesRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("reference-types-route")).toBeInTheDocument()
  })

  it("accepts all valid ReferenceTypesTab enum values", () => {
    expect(parseSearch({ tab: "functions" })).toEqual({ tab: "functions" })
    expect(parseSearch({ tab: "categories" })).toEqual({ tab: "categories" })
    expect(parseSearch({ tab: "documents" })).toEqual({ tab: "documents" })
    expect(parseSearch({ tab: "delegations" })).toEqual({ tab: "delegations" })
  })

  it("drops invalid, empty, prototype-property, and non-string tab values", () => {
    expect(parseSearch({})).toEqual({})
    expect(parseSearch({ tab: "" })).toEqual({})
    expect(parseSearch({ tab: "   " })).toEqual({})
    expect(parseSearch({ tab: "unknown" })).toEqual({})
    expect(parseSearch({ tab: "toString" })).toEqual({})
    expect(parseSearch({ tab: "__proto__" })).toEqual({})
    expect(parseSearch({ tab: 99 })).toEqual({})
    expect(parseSearch({ tab: null, extra: "drop" })).toEqual({})
  })
})
