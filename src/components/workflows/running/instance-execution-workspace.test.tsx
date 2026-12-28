// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkflowInstanceExecutionWorkspace } from "./instance-execution-workspace"

const mockRefreshAll = vi.fn()
const mockViewerState = {
  isLoading: false,
  isError: false,
  instance: null as Record<string, unknown> | null,
  definition: null as Record<string, unknown> | null,
  isMobile: false,
  autoPoll: false,
  setAutoPoll: vi.fn(),
  subflowPath: [],
  setSubflowPath: vi.fn(),
  navigateToSubflow: vi.fn(),
  viewMode: "map",
  setViewMode: vi.fn(),
  graph: { kind: "flowchart" },
  displayGraph: { nodes: [], edges: [], kind: "flowchart", layoutDirection: "LR" },
  summary: {
    status: "completed",
    headline: "Done",
    subtext: "Finished",
    visitedCount: 1,
    totalCount: 1,
    unitLabel: "steps",
    journeySteps: [],
    waitingActions: [],
  },
  story: [],
  journal: [],
  variables: [],
  selectedNodeId: null,
  selectedEdgeId: null,
  setSelectedNodeId: vi.fn(),
  setSelectedEdgeId: vi.fn(),
  setHoverTarget: vi.fn(),
  refreshAll: mockRefreshAll,
}

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
}))

vi.mock("@xyflow/react", () => ({
  ReactFlowProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/hooks/use-workflow-instances", () => ({
  useWorkflowInstanceExecutionViewer: () => mockViewerState,
  useWorkflowInstanceMutations: () => ({
    cancelInstance: vi.fn(),
    exportInstance: vi.fn(),
  }),
}))

vi.mock("@/components/workflows/running/instance-desktop-body", () => ({
  InstanceDesktopSplitBody: () => <div data-testid="desktop-split-body" />,
}))

vi.mock("@/components/workflows/running/instance-live-idle-dialog", () => ({
  InstanceLiveIdleGuard: () => null,
}))

beforeEach(() => {
  mockViewerState.isLoading = false
  mockViewerState.isError = false
  mockViewerState.instance = null
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe("WorkflowInstanceExecutionWorkspace", () => {
  it("renders loading skeleton", () => {
    mockViewerState.isLoading = true
    render(<WorkflowInstanceExecutionWorkspace instanceId="inst-1" />)
    expect(screen.getByRole("status", { name: "Loading workflow instance..." })).toBeInTheDocument()
  })

  it("renders error state and retries", async () => {
    const user = userEvent.setup()
    mockViewerState.isError = true
    render(<WorkflowInstanceExecutionWorkspace instanceId="inst-missing" />)
    expect(screen.getByText("Workflow instance not found")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefreshAll).toHaveBeenCalledTimes(1)
  })

  it("renders top bar and desktop body when instance is loaded", () => {
    mockViewerState.instance = { id: "inst-1", name: "Run Alpha", status: "Finished" }
    render(<WorkflowInstanceExecutionWorkspace instanceId="inst-1" />)
    expect(screen.getByText("Run Alpha")).toBeInTheDocument()
    expect(screen.getByTestId("desktop-split-body")).toBeInTheDocument()
  })
})
