// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { ElsaSequenceStepNode } from "./elsa-sequence-step-node"

vi.mock("@xyflow/react", () => ({
  Handle: ({ id, type }: { id: string; type: string }) => (
    <div data-testid={`handle-${type}-${id}`} />
  ),
  Position: { Top: "top", Bottom: "bottom" },
}))

afterEach(() => {
  cleanup()
})

describe("ElsaSequenceStepNode", () => {
  it("renders step #1 First badge, disables Move Up, and calls action callbacks", async () => {
    const user = userEvent.setup()
    const onInsertAfter = vi.fn()
    const onMoveStep = vi.fn()
    const onCloneNode = vi.fn()
    const onDeleteNode = vi.fn()

    const data: ElsaCanvasNode["data"] = {
      activity: { id: "s1", type: "Elsa.WriteLine" },
      label: "First Step",
      subtitle: "WriteLine",
      categoryVisual: {
        categoryLabel: "Console",
        iconKey: "terminal",
        headerBgClass: "bg-muted",
        iconTextClass: "text-foreground",
      },
      hasTargetPort: true,
      outputPorts: [],
      canStartWorkflow: false,
      readOnly: false,
      sequenceMeta: {
        stepIndex: 0,
        totalSteps: 2,
        onInsertAfter,
        onMoveStep,
        onCloneNode,
        onDeleteNode,
      },
    }

    render(
      <ElsaSequenceStepNode
        id="s1"
        type="elsaSequenceStep"
        data={data}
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
    expect(screen.getByText("First")).toBeInTheDocument()
    expect(screen.getByTitle("Move step up")).toBeDisabled()

    await user.click(screen.getByTitle("Insert step after"))
    await user.click(screen.getByTitle("Move step down"))
    await user.click(screen.getByTitle("Clone step"))
    await user.click(screen.getByTitle("Delete step"))

    expect(onInsertAfter).toHaveBeenCalledWith("s1")
    expect(onMoveStep).toHaveBeenCalledWith("s1", "down")
    expect(onCloneNode).toHaveBeenCalledWith("s1")
    expect(onDeleteNode).toHaveBeenCalledWith("s1")
  })
})
