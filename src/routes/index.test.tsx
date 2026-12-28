// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/shell/routes/shell-route-pages", () => ({
  IndexRedirectPage: () => <div data-testid="index-redirect-page">IndexRedirectPage</div>,
}))

import { Route } from "./index"

afterEach(() => {
  cleanup()
})

describe("/ route", () => {
  it("wires IndexRedirectPage as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("index-redirect-page")).toBeInTheDocument()
  })
})
