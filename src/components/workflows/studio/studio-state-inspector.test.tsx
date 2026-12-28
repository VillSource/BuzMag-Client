// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { StudioStateInspector } from "./studio-state-inspector"

vi.mock("@/components/workflows/studio/studio-activity-slot-picker", () => ({
  StudioActivitySlotCard: ({ title }: { title: string }) => <div>Slot:{title}</div>,
}))

vi.mock("@/components/workflows/studio/studio-state-outbound-section", () => ({
  StateOutboundSection: () => <div>Outbound Section</div>,
}))

afterEach(() => {
  cleanup()
})

describe("StudioStateInspector", () => {
  it("renders Initial and Terminal badges, renames on Enter, and shows validation error", async () => {
    const user = userEvent.setup()
    const onRenameState = vi.fn().mockReturnValue("Name already exists")
    const onSetInitial = vi.fn()
    const node: ElsaCanvasNode = {
      id: "Draft",
      type: "elsaState",
      position: { x: 0, y: 0 },
      data: {
        activity: { id: "Draft", type: "Elsa.State" },
        label: "Draft",
        subtitle: "State",
        categoryVisual: {
          categoryLabel: "State",
          iconKey: "box",
          headerBgClass: "",
          iconTextClass: "",
        },
        hasTargetPort: true,
        outputPorts: [],
        canStartWorkflow: false,
        readOnly: false,
        stateMeta: { isInitial: true, outboundCount: 0 },
      },
    }

    render(
      <StudioStateInspector
        node={node}
        allStates={[node]}
        outboundEdges={[]}
        descriptorMap={new Map()}
        categorizedDescriptors={[]}
        expressionDescriptors={[]}
        variables={[]}
        workflowInputs={[]}
        workflowOutputs={[]}
        onRenameState={onRenameState}
        onSetInitial={onSetInitial}
        onUpdateActivity={vi.fn()}
        onAddTransition={vi.fn()}
        onSelectTransition={vi.fn()}
        onReorderTransition={vi.fn()}
        onCloneState={vi.fn()}
        onDeleteState={vi.fn()}
      />
    )

    expect(screen.getByText("Initial")).toBeInTheDocument()
    expect(screen.getByText("Terminal")).toBeInTheDocument()
    expect(screen.getByText("Slot:On Entry")).toBeInTheDocument()
    expect(screen.getByText("Slot:On Exit")).toBeInTheDocument()

    const nameInput = screen.getByDisplayValue("Draft")
    await user.type(nameInput, "2{Enter}")
    expect(onRenameState).toHaveBeenCalledWith("Draft", "Draft2")
    expect(screen.getByText("Name already exists")).toBeInTheDocument()

    await user.click(screen.getByRole("switch"))
    expect(onSetInitial).toHaveBeenCalledWith("Draft")
  })
})
