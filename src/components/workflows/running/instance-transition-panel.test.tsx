// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasEdge } from "@/lib/workflows/workflow-types"
import { InstanceTransitionPanel } from "./instance-transition-panel"

vi.mock("@/components/workflows/running/instance-transition-telemetry", () => ({
  SlotTelemetrySection: ({ activity }: { activity: { id: string } }) => (
    <div>Telemetry:{activity.id}</div>
  ),
}))

afterEach(() => {
  cleanup()
})

describe("InstanceTransitionPanel", () => {
  it("returns null when edge has no transition metadata", () => {
    const edge: ElsaCanvasEdge = { id: "e1", source: "a", target: "b" }
    const { container } = render(
      <InstanceTransitionPanel instanceId="i1" edge={edge} executionMap={new Map()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders trigger and action cards, opens subflow, and expands telemetry", async () => {
    const user = userEvent.setup()
    const onOpenSubflow = vi.fn()
    const edge: ElsaCanvasEdge = {
      id: "e1",
      source: "s1",
      target: "s2",
      data: {
        inspectMeta: { status: "taken", firedCount: 2 },
        transition: {
          id: "t1",
          from: "Draft",
          to: "Approved",
          trigger: { id: "tr1", type: "Elsa.Event", name: "Submit" },
          action: { id: "ac1", type: "Elsa.Flowchart", name: "ApprovalSubflow" },
        },
      },
    }

    render(
      <InstanceTransitionPanel
        instanceId="i1"
        edge={edge}
        executionMap={new Map()}
        onOpenSubflow={onOpenSubflow}
      />
    )

    expect(screen.getByText("Draft")).toBeInTheDocument()
    expect(screen.getByText("Approved")).toBeInTheDocument()
    expect(screen.getByText("Fired 2×")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open Subflow" }))
    expect(onOpenSubflow).toHaveBeenCalledWith(
      expect.objectContaining({ ownerKind: "transition", nodeId: "e1", slotKey: "action" })
    )

    const telemetryBtns = screen.getAllByRole("button", { name: "Technical Telemetry" })
    await user.click(telemetryBtns[0])
    expect(screen.getByText("Telemetry:tr1")).toBeInTheDocument()
  })
})
