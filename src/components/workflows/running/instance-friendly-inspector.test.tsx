// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { InstanceFriendlyInspector } from "./instance-friendly-inspector"

afterEach(() => {
  cleanup()
})

const baseSummary = {
  status: "completed" as const,
  headline: "Finished cleanly",
  subtext: "All steps passed",
  visitedCount: 2,
  totalCount: 2,
  unitLabel: "steps",
  journeySteps: [],
  waitingActions: [],
}

describe("InstanceFriendlyInspector", () => {
  it("renders Run Summary when no node is selected", () => {
    render(
      <InstanceFriendlyInspector
        instance={{ id: "inst-1", status: "Finished" }}
        summary={baseSummary}
        selectedNode={null}
        executions={[]}
        variables={[]}
      />
    )
    expect(screen.getByText("Run Summary")).toBeInTheDocument()
    expect(screen.getByText("Finished cleanly")).toBeInTheDocument()
  })

  it("renders selected node fault message and expands technical telemetry", async () => {
    const user = userEvent.setup()
    const node: ElsaCanvasNode = {
      id: "n1",
      type: "elsaActivity",
      position: { x: 0, y: 0 },
      data: {
        activity: { id: "n1", type: "Elsa.SendHttpRequest" },
        label: "Call API",
        subtitle: "Http",
        categoryVisual: {
          categoryLabel: "HTTP",
          iconKey: "globe",
          headerBgClass: "",
          iconTextClass: "",
        },
        hasTargetPort: true,
        outputPorts: [],
        canStartWorkflow: false,
        readOnly: true,
        inspectMeta: {
          status: "faulted",
          visitCount: 1,
          durationMs: 250,
          faultMessage: "502 Bad Gateway",
        },
      },
    }

    render(
      <InstanceFriendlyInspector
        instance={{ id: "inst-1" }}
        summary={baseSummary}
        selectedNode={node}
        executions={[{ id: "rec-1", outputs: { code: 502 } }]}
        variables={[]}
        onClose={vi.fn()}
      />
    )

    expect(screen.getByText("Call API")).toBeInTheDocument()
    expect(screen.getByText("502 Bad Gateway")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Technical Telemetry & JSON" }))
    expect(screen.getByText("Run #1")).toBeInTheDocument()
  })
})
