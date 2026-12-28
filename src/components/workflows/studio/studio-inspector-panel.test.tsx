// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioInspectorBody, StudioMobileDrawers } from "./studio-inspector-panel"

vi.mock("@/components/workflows/studio/studio-inspector-tabs", () => ({
  StudioSelectionInspector: () => <div>Selection Inspector</div>,
  StudioWorkflowLevelTabs: ({ activeTab }: { activeTab: string }) => (
    <div>Workflow Tab:{activeTab}</div>
  ),
}))

vi.mock("@/components/workflows/studio/studio-toolbox-panel", () => ({
  StudioToolboxPanel: () => <div>Toolbox Panel</div>,
}))

afterEach(() => {
  cleanup()
})

function buildStudio(patch: Record<string, unknown> = {}) {
  return {
    draftModel: { definitionId: "d1", isReadonly: false },
    selectedNode: null,
    selectedEdge: null,
    inspectorTab: "properties",
    setInspectorTab: vi.fn(),
    isEditableFlowchart: true,
    activeKind: "flowchart",
    nodes: [],
    seq: { insertAfterNodeId: null, setInsertAfterNodeId: vi.fn() },
    sm: { addStateNode: vi.fn() },
    catalog: { categorizedDescriptors: [], isLoadingCatalog: false },
    addActivityNode: vi.fn(),
    ...patch,
  } as unknown as Parameters<typeof StudioInspectorBody>[0]["studio"]
}

describe("StudioInspectorBody", () => {
  it("returns null without draftModel and falls back to properties when node tab has no selection", () => {
    const { container, rerender } = render(
      <StudioInspectorBody studio={buildStudio({ draftModel: null })} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(<StudioInspectorBody studio={buildStudio({ inspectorTab: "node" })} />)
    expect(screen.getByText("Workflow Tab:properties")).toBeInTheDocument()
  })

  it("switches tabs and shows Selection Inspector when a node is selected", async () => {
    const user = userEvent.setup()
    const setInspectorTab = vi.fn()
    render(
      <StudioInspectorBody
        studio={buildStudio({
          inspectorTab: "node",
          selectedNode: { id: "n1", data: { label: "Step 1" } },
          setInspectorTab,
        })}
      />
    )
    expect(screen.getByText("Selection Inspector")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Vars" }))
    expect(setInspectorTab).toHaveBeenCalledWith("variables")
  })
})

describe("StudioMobileDrawers", () => {
  it("renders toolbox drawer when open", () => {
    render(
      <StudioMobileDrawers
        studio={buildStudio()}
        canEdit
        toolboxOpen
        inspectorOpen={false}
        onToolboxOpenChange={vi.fn()}
        onInspectorOpenChange={vi.fn()}
      />
    )
    expect(screen.getByText("Add Elsa Activity")).toBeInTheDocument()
    expect(screen.getByText("Toolbox Panel")).toBeInTheDocument()
  })
})
