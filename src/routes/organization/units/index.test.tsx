// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { isRedirect } from "@tanstack/react-router"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/organization/routes/organization-route-pages", () => ({
  OrgUnitsRoute: () => <div data-testid="org-units-route">OrgUnitsRoute</div>,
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

function invokeBeforeLoad(search: { tab?: "units" | "types" }): unknown {
  const beforeLoad = Route.options.beforeLoad as
    | ((args: { search: { tab?: "units" | "types" } }) => unknown)
    | undefined
  expect(beforeLoad).toBeDefined()
  try {
    beforeLoad?.({ search })
  } catch (err) {
    return err
  }
  return undefined
}

afterEach(() => {
  cleanup()
})

describe("/organization/units/ route", () => {
  it("wires OrgUnitsRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("org-units-route")).toBeInTheDocument()
  })

  it("accepts valid tab values and drops invalid ones", () => {
    expect(parseSearch({ tab: "units" })).toEqual({ tab: "units" })
    expect(parseSearch({ tab: "types" })).toEqual({ tab: "types" })
    expect(parseSearch({})).toEqual({})
    expect(parseSearch({ tab: "" })).toEqual({})
    expect(parseSearch({ tab: "invalid" })).toEqual({})
    expect(parseSearch({ tab: 123 })).toEqual({})
  })

  it("redirects tab=types to /organization/unit-types", () => {
    const thrown = invokeBeforeLoad({ tab: "types" })
    expect(isRedirect(thrown)).toBe(true)
    if (isRedirect(thrown)) {
      expect(thrown.options.to).toBe("/organization/unit-types")
    }
  })

  it("does not redirect for tab=units or empty search", () => {
    expect(invokeBeforeLoad({ tab: "units" })).toBeUndefined()
    expect(invokeBeforeLoad({})).toBeUndefined()
  })
})
