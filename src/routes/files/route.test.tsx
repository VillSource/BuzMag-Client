// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { type ComponentType, Suspense } from "react"
type RouteComp = ComponentType & { preload?: () => Promise<void> }
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/files/routes/files-route-pages", () => ({
  FilesRouteLayout: () => <div data-testid="files-route-layout">FilesRouteLayout</div>,
}))

import { Route } from "./route"

afterEach(() => {
  cleanup()
})

describe("/files layout route", () => {
  it("wires FilesRouteLayout as route component", async () => {
    expect(Route.options.component).toBeDefined()
    const Component = Route.options.component as RouteComp
    await Component.preload?.()
    render(
      <Suspense fallback={null}>
        <Component />
      </Suspense>
    )
    expect(await screen.findByTestId("files-route-layout")).toBeInTheDocument()
  })
})
