// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { StudioNodeSubflowsCard } from "./studio-node-subflows-card"

afterEach(() => {
  cleanup()
})

describe("StudioNodeSubflowsCard", () => {
  it("returns null for leaf activity with no subflow slots", () => {
    const node: ElsaCanvasNode = {
      id: "n1",
      type: "elsaActivity",
      position: { x: 0, y: 0 },
      data: {
        activity: { id: "n1", type: "Elsa.WriteLine" },
        label: "Write",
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
    const { container } = render(<StudioNodeSubflowsCard node={node} onOpenSubflow={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders subflow slot button for container activity and calls onOpenSubflow", async () => {
    const user = userEvent.setup()
    const onOpenSubflow = vi.fn()
    const node: ElsaCanvasNode = {
      id: "c1",
      type: "elsaActivity",
      position: { x: 0, y: 0 },
      data: {
        activity: {
          id: "c1",
          type: "Elsa.Sequence",
          activities: [{ id: "a1", type: "Elsa.WriteLine" }],
        },
        label: "Main Seq",
        subtitle: "Sequence",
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
      },
    }
    render(<StudioNodeSubflowsCard node={node} onOpenSubflow={onOpenSubflow} />)
    expect(screen.getByText("1 step")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Open" }))
    expect(onOpenSubflow).toHaveBeenCalledWith(
      expect.objectContaining({ nodeId: "c1", label: "Main Seq" })
    )
  })
})
