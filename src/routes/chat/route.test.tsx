// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/chat/routes/chat-route-pages", () => ({
  ChatRouteLayout: () => <div data-testid="chat-route-layout">ChatRouteLayout</div>,
}))

import { Route } from "./route"

afterEach(() => {
  cleanup()
})

describe("/chat layout route", () => {
  it("wires ChatRouteLayout as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("chat-route-layout")).toBeInTheDocument()
  })
})
