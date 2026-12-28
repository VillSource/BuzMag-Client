// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { InstanceNodeExecutionPanel } from "./instance-node-execution-panel"

afterEach(() => {
  cleanup()
})

describe("InstanceNodeExecutionPanel", () => {
  const instance = {
    id: "inst-1",
    workflowState: {
      incidents: [{ activityId: "a1", activityType: "Elsa.Http", message: "Timeout" }],
      input: { foo: "bar" },
    },
  }

  it("defaults to Variables & Incidents when no node is selected", () => {
    render(
      <InstanceNodeExecutionPanel
        instance={instance}
        selectedNode={null}
        executions={[]}
        variables={[{ id: "v1", name: "Total", value: 99 }]}
      />
    )
    expect(screen.getByText("Incidents (1)")).toBeInTheDocument()
    expect(screen.getByText("Timeout")).toBeInTheDocument()
    expect(screen.getByText("Total")).toBeInTheDocument()
  })

  it("shows step executions and exception details when a node is selected", async () => {
    const user = userEvent.setup()
    render(
      <InstanceNodeExecutionPanel
        instance={instance}
        selectedNode={{
          id: "n1",
          type: "elsaActivity",
          position: { x: 0, y: 0 },
          data: {
            activity: { id: "n1", type: "Elsa.Http" },
            label: "Call Webhook",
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
          },
        }}
        executions={[
          {
            id: "r1",
            status: "Faulted",
            exception: { type: "HttpError", message: "500 Internal" },
          },
        ]}
        variables={[]}
      />
    )
    expect(screen.getByText("HttpError")).toBeInTheDocument()
    expect(screen.getByText("500 Internal")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Variables & Incidents" }))
    expect(screen.getByText("No runtime variables recorded on this instance.")).toBeInTheDocument()
  })
})
