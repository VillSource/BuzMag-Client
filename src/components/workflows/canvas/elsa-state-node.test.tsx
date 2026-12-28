// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { ElsaStateNode } from "./elsa-state-node"

vi.mock("@xyflow/react", () => ({
  Handle: ({ id, type }: { id: string; type: string }) => (
    <div data-testid={`handle-${type}-${id}`} />
  ),
  Position: { Left: "left", Right: "right" },
}))

afterEach(() => {
  cleanup()
})

function buildStateNodeData(patch: Partial<ElsaCanvasNode["data"]> = {}): ElsaCanvasNode["data"] {
  return {
    activity: { id: "st1", type: "Elsa.State", name: "Draft" },
    label: "Draft",
    subtitle: "State",
    categoryVisual: {
      categoryLabel: "State",
      iconKey: "box",
      headerBgClass: "bg-muted",
      iconTextClass: "text-foreground",
    },
    hasTargetPort: true,
    outputPorts: [],
    canStartWorkflow: false,
    readOnly: false,
    ...patch,
  }
}

describe("ElsaStateNode", () => {
  it("renders studio mode badges and triggers state actions", async () => {
    const user = userEvent.setup()
    const onSetInitial = vi.fn()
    const onAddTransitionFrom = vi.fn()
    const onCloneState = vi.fn()
    const onDeleteState = vi.fn()

    render(
      <ElsaStateNode
        id="st1"
        type="elsaState"
        data={buildStateNodeData({
          stateMeta: {
            isInitial: true,
            outboundCount: 0,
            onSetInitial,
            onAddTransitionFrom,
            onCloneState,
            onDeleteState,
          },
        })}
        selected={false}
        dragging={false}
        zIndex={0}
        selectable
        deletable
        draggable
        isConnectable
        positionAbsoluteX={0}
        positionAbsoluteY={0}
      />
    )

    expect(screen.getByText("Initial")).toBeInTheDocument()
    expect(screen.getByText("Terminal")).toBeInTheDocument()
    await user.click(screen.getByTitle("Set as initial state"))
    await user.click(screen.getByTitle("Add outbound transition"))
    await user.click(screen.getByTitle("Clone state"))
    await user.click(screen.getByTitle("Delete state"))

    expect(onSetInitial).toHaveBeenCalledWith("st1")
    expect(onAddTransitionFrom).toHaveBeenCalledWith("st1")
    expect(onCloneState).toHaveBeenCalledWith("st1")
    expect(onDeleteState).toHaveBeenCalledWith("st1")
  })

  it("renders inspect mode card when inspectMeta is provided", () => {
    render(
      <ElsaStateNode
        id="st1"
        type="elsaState"
        data={buildStateNodeData({
          readOnly: true,
          inspectMeta: { status: "completed", visitOrder: 1, visitCount: 1 },
        })}
        selected={false}
        dragging={false}
        zIndex={0}
        selectable
        deletable
        draggable
        isConnectable
        positionAbsoluteX={0}
        positionAbsoluteY={0}
      />
    )
    expect(screen.getByText("#1")).toBeInTheDocument()
    expect(screen.queryByTitle("Delete state")).not.toBeInTheDocument()
  })
})
