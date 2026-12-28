// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { StudioNodeInspector } from "./studio-node-inspector"

vi.mock("@/components/workflows/studio/studio-input-field", () => ({
  StudioInputField: ({ descriptor }: { descriptor: { name?: string } }) => (
    <div>Input:{descriptor.name}</div>
  ),
}))

vi.mock("@/components/workflows/studio/studio-fork-branches-field", () => ({
  StudioForkBranchesField: () => <div>Fork Branches Field</div>,
}))

vi.mock("@/components/workflows/studio/studio-switch-cases-field", () => ({
  StudioSwitchCasesField: () => <div>Switch Cases Field</div>,
}))

afterEach(() => {
  cleanup()
})

function buildNode(type: string): ElsaCanvasNode {
  return {
    id: "n1",
    type: "elsaActivity",
    position: { x: 0, y: 0 },
    data: {
      activity: { id: "n1", type },
      label: "Router",
      subtitle: type,
      categoryVisual: {
        categoryLabel: "Control",
        iconKey: "git-branch",
        headerBgClass: "",
        iconTextClass: "",
      },
      hasTargetPort: true,
      outputPorts: [],
      canStartWorkflow: false,
      readOnly: false,
      descriptor: {
        typeName: type,
        inputs: [
          { name: "cases", isBrowsable: true },
          { name: "branches", isBrowsable: true },
          { name: "note", isBrowsable: true },
        ],
      },
    },
  }
}

describe("StudioNodeInspector", () => {
  it("renders Switch cases field and hides raw cases input", async () => {
    const user = userEvent.setup()
    const onCloneNode = vi.fn()
    const onDeleteNode = vi.fn()
    render(
      <StudioNodeInspector
        node={buildNode("Elsa.Switch")}
        expressionDescriptors={[]}
        variables={[]}
        workflowInputs={[]}
        workflowOutputs={[]}
        onUpdateActivity={vi.fn()}
        onCloneNode={onCloneNode}
        onDeleteNode={onDeleteNode}
      />
    )
    expect(screen.getByText("Switch Cases Field")).toBeInTheDocument()
    expect(screen.queryByText("Input:cases")).not.toBeInTheDocument()
    expect(screen.getByText("Input:note")).toBeInTheDocument()

    await user.click(screen.getByTitle("Duplicate activity node (Ctrl+D)"))
    await user.click(screen.getByTitle("Delete activity node"))
    expect(onCloneNode).toHaveBeenCalledTimes(1)
    expect(onDeleteNode).toHaveBeenCalledTimes(1)
  })

  it("renders Fork branches field and hides raw branches input", () => {
    render(
      <StudioNodeInspector
        node={buildNode("Elsa.Fork")}
        expressionDescriptors={[]}
        variables={[]}
        workflowInputs={[]}
        workflowOutputs={[]}
        onUpdateActivity={vi.fn()}
        onDeleteNode={vi.fn()}
      />
    )
    expect(screen.getByText("Fork Branches Field")).toBeInTheDocument()
    expect(screen.queryByText("Input:branches")).not.toBeInTheDocument()
  })
})
