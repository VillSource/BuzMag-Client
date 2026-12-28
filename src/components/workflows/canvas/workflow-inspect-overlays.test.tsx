// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  InspectStatusLegend,
  InspectViewModeSwitcher,
  WorkflowInspectCanvasOverlays,
} from "./workflow-inspect-overlays"

vi.mock("@xyflow/react", () => ({
  Panel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

afterEach(() => {
  cleanup()
})

describe("InspectViewModeSwitcher", () => {
  it("marks active tab and calls onChange for another mode", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<InspectViewModeSwitcher value="map" onChange={onChange} />)

    const tabs = screen.getAllByRole("tab")
    expect(tabs[0]).toHaveAttribute("aria-selected", "true")
    await user.click(tabs[2])
    expect(onChange).toHaveBeenCalledWith("journey")
  })
})

describe("InspectStatusLegend", () => {
  it("collapses and expands legend items", async () => {
    const user = userEvent.setup()
    render(<InspectStatusLegend />)
    expect(screen.getByText("Done")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Key" }))
    expect(screen.queryByText("Done")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Key" }))
    expect(screen.getByText("Done")).toBeInTheDocument()
  })
})

describe("WorkflowInspectCanvasOverlays", () => {
  it("renders both switcher and legend panels", () => {
    render(<WorkflowInspectCanvasOverlays viewMode="path" onChangeViewMode={vi.fn()} />)
    expect(
      screen.getByRole("tablist", { name: "Execution visualization mode" })
    ).toBeInTheDocument()
    expect(screen.getByText("Key")).toBeInTheDocument()
  })
})
