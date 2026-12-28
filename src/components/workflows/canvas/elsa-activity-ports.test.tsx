// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { Position } from "@xyflow/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ActivityBottomPorts, HorizontalMultiPortList } from "./elsa-activity-ports"

vi.mock("@xyflow/react", () => ({
  Handle: ({ id, title, position }: { id: string; title?: string; position: string }) => (
    <div data-testid={`handle-${id}`} data-position={position} title={title} />
  ),
  Position: { Left: "left", Right: "right", Top: "top", Bottom: "bottom" },
}))

afterEach(() => {
  cleanup()
})

const multiPorts = [
  { name: "True", displayName: "Yes", tone: "success" as const },
  { name: "False", displayName: "No", tone: "danger" as const },
]

describe("HorizontalMultiPortList", () => {
  it("returns null for zero or single port", () => {
    const { container } = render(
      <HorizontalMultiPortList outputPorts={[{ name: "Done", displayName: "Done" }]} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders labels and right-side handles for multiple ports", () => {
    render(<HorizontalMultiPortList outputPorts={multiPorts} />)
    expect(screen.getByText("Yes")).toBeInTheDocument()
    expect(screen.getByText("No")).toBeInTheDocument()
    expect(screen.getByTestId("handle-True")).toHaveAttribute("data-position", "right")
    expect(screen.getByTestId("handle-False")).toHaveAttribute("data-position", "right")
  })
})

describe("ActivityBottomPorts", () => {
  it("renders a single handle at sourcePosition for one port", () => {
    render(
      <ActivityBottomPorts
        outputPorts={[{ name: "Done", displayName: "Done", tone: "warning" }]}
        sourcePosition={Position.Bottom}
        isHorizontal={false}
      />
    )
    expect(screen.getByTestId("handle-Done")).toHaveAttribute("data-position", "bottom")
  })

  it("returns null when horizontal with multiple ports or when empty", () => {
    const { container, rerender } = render(
      <ActivityBottomPorts outputPorts={multiPorts} sourcePosition={Position.Right} isHorizontal />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <ActivityBottomPorts outputPorts={[]} sourcePosition={Position.Bottom} isHorizontal={false} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders bottom port strip for vertical multi-port layout", () => {
    render(
      <ActivityBottomPorts
        outputPorts={multiPorts}
        sourcePosition={Position.Bottom}
        isHorizontal={false}
      />
    )
    expect(screen.getByText("Yes")).toBeInTheDocument()
    expect(screen.getByText("No")).toBeInTheDocument()
  })
})
