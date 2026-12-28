// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Position } from "@xyflow/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasEdge } from "@/lib/workflows/workflow-types"
import { ElsaDeletableEdge } from "./elsa-deletable-edge"

vi.mock("@xyflow/react", () => ({
  BaseEdge: ({ id, path }: { id: string; path: string }) => (
    <path data-testid={`edge-${id}`} d={path} />
  ),
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Position: { Left: "left", Right: "right", Top: "top", Bottom: "bottom" },
  getSmoothStepPath: () => ["M0,0 L100,100", 50, 50],
  getBezierPath: () => ["M0,0 C50,0 50,100 100,100", 50, 50],
}))

afterEach(() => {
  cleanup()
})

function buildEdgeProps(data?: ElsaCanvasEdge["data"], selected = false) {
  return {
    id: "e1",
    source: "a",
    target: "b",
    sourceX: 0,
    sourceY: 0,
    targetX: 100,
    targetY: 100,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    selected,
    data,
  }
}

describe("ElsaDeletableEdge", () => {
  it("renders edge label button and delete button when selected and editable", async () => {
    const user = userEvent.setup()
    const onSelectEdge = vi.fn()
    const onDeleteEdge = vi.fn()
    render(
      <svg>
        <ElsaDeletableEdge
          {...buildEdgeProps(
            {
              portLabel: "Approved",
              showPortLabel: true,
              isStateTransition: true,
              hasTrigger: true,
              onSelectEdge,
              onDeleteEdge,
            },
            true
          )}
        />
      </svg>
    )

    expect(screen.getByTestId("edge-e1")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Approved" }))
    expect(onSelectEdge).toHaveBeenCalledWith("e1")

    await user.click(screen.getByRole("button", { name: "Delete connection" }))
    expect(onDeleteEdge).toHaveBeenCalledWith("e1")
  })

  it("hides delete button when readOnly or sequence link", () => {
    const { rerender } = render(
      <svg>
        <ElsaDeletableEdge {...buildEdgeProps({ readOnly: true, onDeleteEdge: vi.fn() }, true)} />
      </svg>
    )
    expect(screen.queryByRole("button", { name: "Delete connection" })).not.toBeInTheDocument()

    rerender(
      <svg>
        <ElsaDeletableEdge
          {...buildEdgeProps({ isSequenceLink: true, onDeleteEdge: vi.fn() }, true)}
        />
      </svg>
    )
    expect(screen.queryByRole("button", { name: "Delete connection" })).not.toBeInTheDocument()
  })
})
