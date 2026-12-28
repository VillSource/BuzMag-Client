// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { NodeCommonTab, NodeOutputsTab } from "./studio-node-inspector-tabs"

afterEach(() => {
  cleanup()
})

describe("NodeOutputsTab", () => {
  it("shows empty message when descriptor has no browsable outputs", () => {
    const node: ElsaCanvasNode = {
      id: "n1",
      type: "elsaActivity",
      position: { x: 0, y: 0 },
      data: {
        activity: { id: "n1", type: "Elsa.WriteLine" },
        label: "WriteLine",
        subtitle: "WriteLine",
        categoryVisual: {
          categoryLabel: "Console",
          iconKey: "terminal",
          headerBgClass: "",
          iconTextClass: "",
        },
        hasTargetPort: true,
        outputPorts: [],
        canStartWorkflow: false,
        readOnly: false,
      },
    }
    render(
      <NodeOutputsTab node={node} variables={[]} workflowOutputs={[]} onUpdateActivity={vi.fn()} />
    )
    expect(
      screen.getByText("This activity does not expose configurable output bindings.")
    ).toBeInTheDocument()
  })
})

describe("NodeCommonTab", () => {
  it("updates display name and toggles canStartWorkflow", async () => {
    const user = userEvent.setup()
    const onUpdateActivity = vi.fn()
    render(
      <NodeCommonTab
        activity={{ id: "act-1", type: "Elsa.Event", name: "" }}
        fallbackName="Receive Event"
        onUpdateActivity={onUpdateActivity}
      />
    )

    expect(screen.getByDisplayValue("act-1")).toBeDisabled()
    await user.type(screen.getByPlaceholderText("Receive Event"), "A")
    expect(onUpdateActivity).toHaveBeenCalled()

    await user.click(screen.getByRole("switch"))
    expect(onUpdateActivity).toHaveBeenCalledTimes(2)
  })
})
