// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { InstanceDesktopSplitBody } from "./instance-desktop-body"

vi.mock("@/components/workflows/canvas/workflow-flow-canvas", () => ({
  WorkflowFlowCanvas: () => <div data-testid="flow-canvas" />,
}))

vi.mock("@/components/workflows/canvas/workflow-inspect-overlays", () => ({
  WorkflowInspectCanvasOverlays: () => <div data-testid="inspect-overlays" />,
}))

vi.mock("@/components/workflows/running/instance-execution-story", () => ({
  InstanceExecutionStory: () => <div data-testid="execution-story" />,
}))

vi.mock("@/components/workflows/running/instance-linear-journey-view", () => ({
  InstanceLinearJourneyView: () => <div data-testid="linear-journey" />,
}))

vi.mock("@/components/workflows/running/instance-mobile-overlays", () => ({
  InstanceInspectorContent: () => <div data-testid="inspector-content" />,
}))

afterEach(() => {
  cleanup()
})

function buildViewer(viewMode: "map" | "journey" = "map", hasInstance = true) {
  return {
    instance: hasInstance ? { id: "inst-1" } : null,
    isMobile: false,
    subflowPath: [],
    viewMode,
    displayGraph: { nodes: [], edges: [], kind: "flowchart", layoutDirection: "LR" },
    story: [],
    journal: [],
    summary: { waitingActions: [] },
    selectedNodeId: null,
    selectedEdgeId: null,
    setHoverTarget: vi.fn(),
    setViewMode: vi.fn(),
    setLayoutDirection: vi.fn(),
  } as unknown as Parameters<typeof InstanceDesktopSplitBody>[0]["viewer"]
}

describe("InstanceDesktopSplitBody", () => {
  it("returns null when viewer has no instance", () => {
    const { container } = render(
      <InstanceDesktopSplitBody
        viewer={buildViewer("map", false)}
        showJournal
        showInspector
        inspectorTab="details"
        onChangeInspectorTab={vi.fn()}
        focusNodeId={null}
        focusKey={0}
        onSelectMilestone={vi.fn()}
        onSelectJournalStep={vi.fn()}
        onSelectCanvasNode={vi.fn()}
        onSelectCanvasEdge={vi.fn()}
        onCloseInspector={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders journal, canvas, and inspector in map mode, or journey view in journey mode", () => {
    const { rerender } = render(
      <InstanceDesktopSplitBody
        viewer={buildViewer("map")}
        showJournal
        showInspector
        inspectorTab="details"
        onChangeInspectorTab={vi.fn()}
        focusNodeId={null}
        focusKey={0}
        onSelectMilestone={vi.fn()}
        onSelectJournalStep={vi.fn()}
        onSelectCanvasNode={vi.fn()}
        onSelectCanvasEdge={vi.fn()}
        onCloseInspector={vi.fn()}
      />
    )
    expect(screen.getByTestId("execution-story")).toBeInTheDocument()
    expect(screen.getByTestId("flow-canvas")).toBeInTheDocument()
    expect(screen.getByTestId("inspector-content")).toBeInTheDocument()

    rerender(
      <InstanceDesktopSplitBody
        viewer={buildViewer("journey")}
        showJournal={false}
        showInspector={false}
        inspectorTab="details"
        onChangeInspectorTab={vi.fn()}
        focusNodeId={null}
        focusKey={0}
        onSelectMilestone={vi.fn()}
        onSelectJournalStep={vi.fn()}
        onSelectCanvasNode={vi.fn()}
        onSelectCanvasEdge={vi.fn()}
        onCloseInspector={vi.fn()}
      />
    )
    expect(screen.queryByTestId("execution-story")).not.toBeInTheDocument()
    expect(screen.getByTestId("linear-journey")).toBeInTheDocument()
  })
})
