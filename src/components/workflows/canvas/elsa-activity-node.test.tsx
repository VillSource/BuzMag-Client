// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"
import { ElsaActivityNode } from "./elsa-activity-node"

vi.mock("@xyflow/react", () => ({
  Handle: ({ id, type, position }: { id: string; type: string; position: string }) => (
    <div data-testid={`handle-${type}-${id}`} data-position={position} />
  ),
  Position: { Left: "left", Right: "right", Top: "top", Bottom: "bottom" },
}))

afterEach(() => {
  cleanup()
})

function buildNodeProps(dataPatch: Partial<ElsaCanvasNode["data"]> = {}) {
  return {
    id: "n1",
    type: "elsaActivity" as const,
    selected: false,
    dragging: false,
    zIndex: 0,
    selectable: true,
    deletable: true,
    draggable: true,
    isConnectable: true,
    positionAbsoluteX: 0,
    positionAbsoluteY: 0,
    data: {
      activity: { id: "n1", type: "Elsa.WriteLine" },
      label: "Log Message",
      subtitle: "WriteLine",
      categoryVisual: {
        categoryLabel: "Console",
        iconKey: "terminal" as const,
        headerBgClass: "bg-muted",
        iconTextClass: "text-foreground",
      },
      hasTargetPort: true,
      outputPorts: [{ name: "Done", displayName: "Done" }],
      canStartWorkflow: false,
      readOnly: false,
      ...dataPatch,
    },
  }
}

describe("ElsaActivityNode", () => {
  it("renders label, subtitle, category, target handle, and trigger badge", () => {
    render(<ElsaActivityNode {...buildNodeProps({ canStartWorkflow: true })} />)
    expect(screen.getByText("Log Message")).toBeInTheDocument()
    expect(screen.getByText("WriteLine")).toBeInTheDocument()
    expect(screen.getByText("Console")).toBeInTheDocument()
    expect(screen.getByText("Trigger")).toBeInTheDocument()
    expect(screen.getByTestId("handle-target-In")).toBeInTheDocument()
  })

  it("hides target handle when hasTargetPort is false and renders execution overlay", () => {
    render(
      <ElsaActivityNode
        {...buildNodeProps({
          hasTargetPort: false,
          execution: {
            status: "Completed",
            executionCount: 2,
            durationMs: 120,
            hasBookmarks: true,
          },
        })}
      />
    )
    expect(screen.queryByTestId("handle-target-In")).not.toBeInTheDocument()
    expect(screen.getByText("Completed")).toBeInTheDocument()
    expect(screen.getByText("Wait")).toBeInTheDocument()
    expect(screen.getByText("×2")).toBeInTheDocument()
  })

  it("renders inspectMeta order chip and status pill instead of trigger badge", () => {
    render(
      <ElsaActivityNode
        {...buildNodeProps({
          canStartWorkflow: true,
          inspectMeta: {
            status: "faulted",
            visitOrder: 3,
            visitCount: 2,
          },
        })}
      />
    )
    expect(screen.getByText("#3")).toBeInTheDocument()
    expect(screen.getByText("×2")).toBeInTheDocument()
    expect(screen.queryByText("Trigger")).not.toBeInTheDocument()
  })
})
