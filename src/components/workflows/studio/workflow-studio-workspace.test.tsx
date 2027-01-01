// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkflowStudioWorkspace } from "./workflow-studio-workspace"

const mockRetryLoad = vi.fn()
const navigate = vi.fn()
vi.mock("@/lib/workflows/workflow-id-factory", () => ({
  generateUniqueWorkflowId: async () => "wf-copy",
}))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockStudio.isMobile }))
const mockStudio = {
  buildSerializedModel: vi.fn(),
  isLoading: false,
  isError: false,
  draftModel: null as Record<string, unknown> | null,
  isMobile: false,
  isEditableFlowchart: true,
  activeKind: "flowchart",
  nodes: [],
  edges: [],
  subflowPath: [],
  elkLayoutTick: 0,
  layoutDirection: "LR",
  selectedNodeId: null,
  selectedNode: null,
  selectedEdge: null,
  saveStatus: "idle",
  lastSavedAt: null,
  isPublishing: false,
  catalog: {
    descriptorMap: new Map(),
    categorizedDescriptors: [],
    isLoadingCatalog: false,
  },
  history: { canUndo: false, canRedo: false, markDirty: vi.fn() },
  seq: { insertAfterNodeId: null, setInsertAfterNodeId: vi.fn(), handleSequenceDragStop: vi.fn() },
  sm: { addStateNode: vi.fn() },
  mutations: {
    saveDefinition: vi.fn(),
    isSaving: false,
    isRunningWorkflow: false,
    exportDefinition: vi.fn(),
    retractDefinition: vi.fn(),
    runWorkflow: vi.fn(),
  },
  retryLoad: mockRetryLoad,
  retrySave: vi.fn(),
  handleSave: vi.fn(),
  updateWorkflowMeta: vi.fn(),
  setInspectorTab: vi.fn(),
  setSelectedNodeId: vi.fn(),
  setSelectedEdgeId: vi.fn(),
  switchActiveSubflowKind: vi.fn(),
  navigateToSubflow: vi.fn(),
  onNodesChange: vi.fn(),
  onEdgesChange: vi.fn(),
  onConnect: vi.fn(),
  addActivityNode: vi.fn(),
  cloneSelectedNode: vi.fn(),
  runAutoLayout: vi.fn(),
  handleUndo: vi.fn(),
  handleRedo: vi.fn(),
  setViewport: vi.fn(),
}

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
}))

vi.mock("@xyflow/react", () => ({
  ReactFlowProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/hooks/use-workflow-studio", () => ({
  useWorkflowStudio: () => mockStudio,
}))

vi.mock("@/components/workflows/canvas/workflow-flow-canvas", () => ({
  WorkflowFlowCanvas: () => <div data-testid="studio-canvas" />,
}))

vi.mock("@/components/workflows/studio/studio-toolbox-panel", () => ({
  StudioToolboxPanel: () => <div data-testid="studio-toolbox" />,
}))

vi.mock("@/components/workflows/studio/studio-inspector-panel", () => ({
  StudioInspectorBody: () => <div data-testid="studio-inspector" />,
  StudioMobileDrawers: () => null,
}))

vi.mock("@/components/workflows/studio/workflow-run-test-modal", () => ({
  WorkflowRunTestModal: () => null,
}))

beforeEach(() => {
  mockStudio.isMobile = false
  mockStudio.isLoading = false
  mockStudio.isError = false
  mockStudio.draftModel = null
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe("WorkflowStudioWorkspace", () => {
  it.each([false, true])(
    "clones the current graph into a new draft (mobile %s)",
    async (mobile) => {
      const user = userEvent.setup()
      mockStudio.isMobile = mobile
      const draft = {
        id: "v3",
        definitionId: "d1",
        name: "Review",
        description: "Original",
        version: 3,
        isPublished: true,
        root: { type: "Elsa.Sequence" },
        variables: [{ id: "amount" }],
      }
      mockStudio.draftModel = draft
      mockStudio.buildSerializedModel.mockReturnValue({
        ...draft,
        root: { ...draft.root, activities: [{ id: "A", nodeId: "v3:Root:A" }] },
      })
      render(<WorkflowStudioWorkspace definitionId="d1" />)
      await user.click(screen.getByRole("button", { name: "More studio actions" }))
      await user.click(
        await screen.findByRole(mobile ? "button" : "menuitem", { name: "Clone workflow" })
      )
      const name = await screen.findByDisplayValue("Copy of Review")
      await user.clear(name)
      await user.type(name, "Second review")
      await user.clear(screen.getByDisplayValue("Original"))
      await user.click(screen.getByRole("button", { name: "Clone & Open Studio" }))
      const { model, publish } = mockStudio.mutations.saveDefinition.mock.calls[0][0]
      expect(publish).toBe(false)
      expect(model).not.toHaveProperty("id")
      expect(model).toMatchObject({
        definitionId: "wf-copy",
        name: "Second review",
        description: null,
        version: 1,
        isPublished: false,
        variables: draft.variables,
        root: { type: "Elsa.Sequence", activities: [{ id: "A", nodeId: "wf-copy:Root:A" }] },
      })
      expect(navigate).toHaveBeenCalledWith({
        to: "/workflows/definitions/$definitionId",
        params: { definitionId: "wf-copy" },
      })
    }
  )

  it("renders loading skeleton", () => {
    mockStudio.isLoading = true
    render(<WorkflowStudioWorkspace definitionId="d1" />)
    expect(screen.getByRole("status", { name: "Loading workflow studio..." })).toBeInTheDocument()
  })

  it("renders error state and retries", async () => {
    const user = userEvent.setup()
    mockStudio.isError = true
    render(<WorkflowStudioWorkspace definitionId="missing" />)
    expect(screen.getByText("Workflow definition not found")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRetryLoad).toHaveBeenCalledTimes(1)
  })

  it("renders readonly banner for readonly workflow definitions", () => {
    mockStudio.draftModel = { definitionId: "d1", name: "Sys Flow", isReadonly: true }
    render(<WorkflowStudioWorkspace definitionId="d1" />)
    expect(screen.getByText(/Read-only code-first workflow definition/)).toBeInTheDocument()
    expect(screen.getByTestId("studio-canvas")).toBeInTheDocument()
  })
})
