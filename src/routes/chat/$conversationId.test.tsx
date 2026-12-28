// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/chat/routes/chat-route-pages", () => ({
  ChatEmptyRoute: () => <div data-testid="chat-empty-route">ChatEmptyRoute</div>,
}))

import { Route } from "./$conversationId"

afterEach(() => {
  cleanup()
})

describe("/chat/$conversationId route", () => {
  it("wires ChatEmptyRoute as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("chat-empty-route")).toBeInTheDocument()
  })
})
