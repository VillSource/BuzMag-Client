// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { StateOutboundSection } from "./studio-state-outbound-section"

afterEach(() => {
  cleanup()
})

const states: ElsaCanvasNode[] = [
  {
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
    },
  },
  {
    id: "Published",
    type: "elsaState",
    position: { x: 100, y: 0 },
    data: {
      activity: { id: "Published", type: "Elsa.State" },
      label: "Published",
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
    },
  },
]

describe("StateOutboundSection", () => {
  it("shows terminal warning when no outbound edges and adds a transition", async () => {
    const user = userEvent.setup()
    const onAddTransition = vi.fn()
    render(
      <StateOutboundSection
        nodeId="Draft"
        allStates={states}
        outboundEdges={[]}
        onAddTransition={onAddTransition}
        onSelectTransition={vi.fn()}
        onReorderTransition={vi.fn()}
      />
    )
    expect(screen.getByText(/Terminal state/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add" }))
    expect(onAddTransition).toHaveBeenCalledWith("Draft", "Published")
  })

  it("renders outbound rows and triggers select and reorder", async () => {
    const user = userEvent.setup()
    const onSelectTransition = vi.fn()
    const onReorderTransition = vi.fn()
    render(
      <StateOutboundSection
        nodeId="Draft"
        allStates={states}
        outboundEdges={[
          { id: "e1", source: "Draft", target: "Published", data: { portLabel: "Publish" } },
          { id: "e2", source: "Draft", target: "Draft", data: { portLabel: "Retry" } },
        ]}
        onAddTransition={vi.fn()}
        onSelectTransition={onSelectTransition}
        onReorderTransition={onReorderTransition}
      />
    )
    await user.click(screen.getByRole("button", { name: /Publish/ }))
    expect(onSelectTransition).toHaveBeenCalledWith("e1")

    const downBtns = screen.getAllByTitle("Evaluate later")
    await user.click(downBtns[0])
    expect(onReorderTransition).toHaveBeenCalledWith("Draft", "e1", "down")
  })
})
