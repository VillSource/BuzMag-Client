// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { FilesEmptyRoute, FilesRouteLayout } from "./files-route-pages"

const mockUseMatch = vi.hoisted(() =>
  vi.fn((): { params: { view: string } } | undefined => undefined)
)

vi.mock("@tanstack/react-router", () => ({
  Outlet: () => <div data-testid="router-outlet" />,
  useMatch: mockUseMatch,
}))

vi.mock("@/components/files/containers/files-workspace-container", () => ({
  FilesWorkspaceContainer: ({ view }: { view?: string }) => (
    <div data-testid="workspace-container">{view ?? "no-view"}</div>
  ),
}))

beforeEach(() => {
  mockUseMatch.mockReset()
  mockUseMatch.mockReturnValue(undefined)
})

afterEach(() => {
  cleanup()
})

describe("FilesRouteLayout", () => {
  it("passes undefined view when /files/$view route does not match", () => {
    render(<FilesRouteLayout />)

    expect(mockUseMatch).toHaveBeenCalledWith({
      from: "/files/$view",
      shouldThrow: false,
    })
    expect(screen.getByTestId("workspace-container")).toHaveTextContent("no-view")
    expect(screen.getByTestId("router-outlet")).toBeInTheDocument()
  })

  it("passes matched view param to FilesWorkspaceContainer", () => {
    mockUseMatch.mockReturnValue({ params: { view: "trash" } })
    render(<FilesRouteLayout />)

    expect(screen.getByTestId("workspace-container")).toHaveTextContent("trash")
  })
})

describe("FilesEmptyRoute", () => {
  it("renders null", () => {
    const { container } = render(<FilesEmptyRoute />)
    expect(container).toBeEmptyDOMElement()
  })
})
