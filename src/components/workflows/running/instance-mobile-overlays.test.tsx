// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  InstanceInspectorContent,
  InstanceMobileExecutionOverlays,
} from "./instance-mobile-overlays"

vi.mock("@/components/workflows/running/instance-data-view", () => ({
  InstanceDataView: () => <div>Mock Data View</div>,
}))
vi.mock("@/components/workflows/running/instance-execution-story", () => ({
  InstanceExecutionStory: () => <div>Mock Story</div>,
}))
vi.mock("@/components/workflows/running/instance-friendly-inspector", () => ({
  InstanceFriendlyInspector: () => <div>Mock Friendly Inspector</div>,
}))
vi.mock("@/components/workflows/running/instance-transition-panel", () => ({
  InstanceTransitionPanel: () => <div>Mock Transition Panel</div>,
}))

afterEach(() => {
  cleanup()
})

function buildViewer() {
  return {
    instance: { id: "inst-1", workflowState: { properties: { p1: 1 } } },
    variables: [{ id: "v1", name: "x", value: 10 }],
    story: [{ id: "m1" }],
    journal: [],
    selectedNodeId: null,
    selectedEdgeId: null,
    selectedGraphNode: null,
    selectedGraphEdge: null,
    summary: { waitingActions: [] },
    executionMap: new Map(),
    nodeExecutions: [],
    isLoadingNodeExecutions: false,
    openSubflow: vi.fn(),
    setHoverTarget: vi.fn(),
    refreshAll: vi.fn(),
  } as unknown as Parameters<typeof InstanceInspectorContent>[0]["viewer"]
}

describe("InstanceInspectorContent", () => {
  it("switches between Details and Data tabs", async () => {
    const user = userEvent.setup()
    const onChangeTab = vi.fn()
    const { rerender } = render(
      <InstanceInspectorContent
        viewer={buildViewer()}
        activeTab="details"
        onChangeTab={onChangeTab}
        onClose={vi.fn()}
      />
    )
    expect(screen.getByText("Mock Friendly Inspector")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Data (2)" }))
    expect(onChangeTab).toHaveBeenCalledWith("data")

    rerender(
      <InstanceInspectorContent viewer={buildViewer()} activeTab="data" onChangeTab={onChangeTab} />
    )
    expect(screen.getByText("Mock Data View")).toBeInTheDocument()
  })
})

describe("InstanceMobileExecutionOverlays", () => {
  it("renders bottom dock and opens story drawer", async () => {
    const user = userEvent.setup()
    const onJournalOpenChange = vi.fn()
    render(
      <InstanceMobileExecutionOverlays
        viewer={buildViewer()}
        journalOpen={false}
        inspectorOpen={false}
        inspectorTab="details"
        onJournalOpenChange={onJournalOpenChange}
        onInspectorOpenChange={vi.fn()}
        onChangeInspectorTab={vi.fn()}
        onSelectMilestone={vi.fn()}
        onSelectStep={vi.fn()}
        onSelectEdge={vi.fn()}
      />
    )
    await user.click(screen.getByRole("button", { name: "Story (1)" }))
    expect(onJournalOpenChange).toHaveBeenCalledWith(true)
  })
})
