// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioSelectionInspector, StudioWorkflowLevelTabs } from "./studio-inspector-tabs"

vi.mock("@/components/workflows/studio/studio-workflow-io-tab", () => ({
  StudioWorkflowIoTab: () => <div>Mock IO Tab</div>,
}))
vi.mock("@/components/workflows/studio/studio-workflow-variables-tab", () => ({
  StudioWorkflowVariablesTab: () => <div>Mock Vars Tab</div>,
}))
vi.mock("@/components/workflows/studio/studio-workflow-settings-tabs", () => ({
  StudioWorkflowPropertiesTab: () => <div>Mock Props Tab</div>,
  StudioWorkflowVersionsTab: () => <div>Mock Versions Tab</div>,
  StudioWorkflowJsonTab: () => <div>Mock JSON Tab</div>,
}))
vi.mock("@/components/workflows/studio/studio-node-inspector", () => ({
  StudioNodeInspector: () => <div>Mock Node Inspector</div>,
}))
vi.mock("@/components/workflows/studio/studio-state-inspector", () => ({
  StudioStateInspector: () => <div>Mock State Inspector</div>,
}))
vi.mock("@/components/workflows/studio/studio-transition-inspector", () => ({
  StudioTransitionInspector: () => <div>Mock Transition Inspector</div>,
}))

afterEach(() => {
  cleanup()
})

const baseStudio = {
  draftModel: { definitionId: "d1", version: 1, variables: [], inputs: [], outputs: [] },
  activeKind: "flowchart",
  selectedNode: { id: "n1", data: { label: "Step 1" } },
  selectedEdge: null,
  nodes: [],
  edges: [],
  versions: [],
  mutations: { isReverting: false, revertToVersion: vi.fn() },
  catalog: {
    descriptorMap: new Map(),
    categorizedDescriptors: [],
    expressionDescriptors: [],
    storageDriverOptions: [],
    variableTypeOptions: [],
    activationStrategies: [],
    incidentStrategies: [],
  },
  updateWorkflowMeta: vi.fn(),
  buildSerializedModel: () => ({}),
  applyRawJsonToCanvas: vi.fn(),
  updateNodeActivity: vi.fn(),
  openSubflow: vi.fn(),
  cloneSelectedNode: vi.fn(),
  deleteSelectedNode: vi.fn(),
  setEdges: vi.fn(),
  setSelectedEdgeId: vi.fn(),
  setSelectedNodeId: vi.fn(),
  setInspectorTab: vi.fn(),
  history: { markDirty: vi.fn() },
  sm: {},
} as unknown as Parameters<typeof StudioWorkflowLevelTabs>[0]["studio"]

describe("StudioWorkflowLevelTabs", () => {
  it.each([
    { tab: "io" as const, expected: "Mock IO Tab" },
    { tab: "variables" as const, expected: "Mock Vars Tab" },
    { tab: "versions" as const, expected: "Mock Versions Tab" },
    { tab: "json" as const, expected: "Mock JSON Tab" },
    { tab: "properties" as const, expected: "Mock Props Tab" },
  ])("renders $expected for activeTab=$tab", ({ tab, expected }) => {
    render(<StudioWorkflowLevelTabs activeTab={tab} studio={baseStudio} readOnly={false} />)
    expect(screen.getByText(expected)).toBeInTheDocument()
  })
})

describe("StudioSelectionInspector", () => {
  it("routes flowchart node to StudioNodeInspector and state machine edge to StudioTransitionInspector", () => {
    const { rerender } = render(<StudioSelectionInspector studio={baseStudio} readOnly={false} />)
    expect(screen.getByText("Mock Node Inspector")).toBeInTheDocument()

    rerender(
      <StudioSelectionInspector
        studio={
          {
            ...baseStudio,
            activeKind: "statemachine",
            selectedEdge: { id: "e1", source: "s1", target: "s2" },
          } as unknown as typeof baseStudio
        }
        readOnly={false}
      />
    )
    expect(screen.getByText("Mock Transition Inspector")).toBeInTheDocument()
  })
})
