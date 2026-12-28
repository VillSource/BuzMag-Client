// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CanvasEmptyOverlay, CanvasFloatingToolbar } from "./workflow-flow-toolbar"

vi.mock("@xyflow/react", () => ({
  Panel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

afterEach(() => {
  cleanup()
})

describe("CanvasFloatingToolbar", () => {
  it("handles undo/redo, layout toggle, auto-layout, fit view, and minimap toggle", async () => {
    const user = userEvent.setup()
    const onUndo = vi.fn()
    const onRedo = vi.fn()
    const onChangeLayoutDirection = vi.fn()
    const onAutoLayout = vi.fn()
    const onFitView = vi.fn()
    const onToggleMiniMap = vi.fn()

    render(
      <CanvasFloatingToolbar
        readOnly={false}
        hasNodes
        layoutDirection="LR"
        canUndo
        canRedo={false}
        showMiniMap={false}
        onUndo={onUndo}
        onRedo={onRedo}
        onChangeLayoutDirection={onChangeLayoutDirection}
        onAutoLayout={onAutoLayout}
        onFitView={onFitView}
        onToggleMiniMap={onToggleMiniMap}
      />
    )

    await user.click(screen.getByTitle("Undo"))
    expect(screen.getByTitle("Redo")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Switch to Vertical layout" }))
    await user.click(screen.getByTitle("Auto-arrange nodes"))
    await user.click(screen.getByTitle("Fit canvas to screen"))
    await user.click(screen.getByTitle("Toggle MiniMap"))

    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(onChangeLayoutDirection).toHaveBeenCalledWith("TB")
    expect(onAutoLayout).toHaveBeenCalledWith("LR")
    expect(onFitView).toHaveBeenCalledTimes(1)
    expect(onToggleMiniMap).toHaveBeenCalledTimes(1)
  })
})

describe("CanvasEmptyOverlay", () => {
  it("renders title and description", () => {
    render(<CanvasEmptyOverlay title="Empty" description="Drop a node" />)
    expect(screen.getByText("Empty")).toBeInTheDocument()
    expect(screen.getByText("Drop a node")).toBeInTheDocument()
  })
})
