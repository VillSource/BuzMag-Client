// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/shell/routes/shell-route-pages", () => ({
  RootLayout: () => <div data-testid="root-layout">RootLayout</div>,
}))

import { Route } from "./__root"

afterEach(() => {
  cleanup()
})

describe("__root route", () => {
  it("registers the root layout component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("root-layout")).toBeInTheDocument()
  })
})
