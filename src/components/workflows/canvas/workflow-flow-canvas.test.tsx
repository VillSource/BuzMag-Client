// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkflowFlowCanvas } from "./workflow-flow-canvas"

vi.mock("@xyflow/react", () => ({
  Background: () => <div data-testid="rf-bg" />,
  BackgroundVariant: { Dots: "dots" },
  Controls: () => <div data-testid="rf-controls" />,
  MiniMap: () => <div data-testid="rf-minimap" />,
  Panel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PanOnScrollMode: { Free: "free" },
  ReactFlow: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="react-flow">{children}</div>
  ),
  useReactFlow: () => ({
    screenToFlowPosition: (p: { x: number; y: number }) => p,
    fitView: vi.fn().mockResolvedValue(true),
    getNode: vi.fn(),
    setCenter: vi.fn(),
    getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
    setViewport: vi.fn(),
  }),
  useNodesInitialized: () => true,
  useUpdateNodeInternals: () => vi.fn(),
  Handle: () => null,
  BaseEdge: () => null,
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Position: { Left: "left", Right: "right", Top: "top", Bottom: "bottom" },
}))

vi.mock("@/hooks/use-flow-wheel-gestures", () => ({
  useFlowWheelGestures: vi.fn(),
}))

afterEach(() => {
  cleanup()
})

describe("WorkflowFlowCanvas", () => {
  it("renders empty overlay copy when nodes array is empty", () => {
    render(<WorkflowFlowCanvas nodes={[]} edges={[]} workflowKind="statemachine" />)
    expect(screen.getByTestId("react-flow")).toBeInTheDocument()
    expect(screen.getByText("Empty state machine")).toBeInTheDocument()
  })

  it("hides empty overlay when nodes exist and shows minimap when requested", () => {
    render(
      <WorkflowFlowCanvas
        nodes={[
          {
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
          },
        ]}
        edges={[]}
        showMiniMapDefault
      />
    )
    expect(screen.queryByText("Empty workflow canvas")).not.toBeInTheDocument()
    expect(screen.getByTestId("rf-minimap")).toBeInTheDocument()
  })
})
