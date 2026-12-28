// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkflowLabelModel } from "@/lib/workflows/workflow-types"
import { WorkflowLabelsWorkspace } from "./labels-workspace"

const mockRefetch = vi.fn()
const mockCreateLabel = vi.fn().mockResolvedValue(undefined)
const mockUpdateLabel = vi.fn().mockResolvedValue(undefined)
const mockDeleteLabel = vi.fn().mockResolvedValue(undefined)

const mockQueryState = {
  isLoading: false,
  isError: false,
  labels: [] as WorkflowLabelModel[],
  refetch: mockRefetch,
}

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-workflow-labels", () => ({
  useWorkflowLabelsQuery: () => mockQueryState,
  useWorkflowLabelMutations: () => ({
    isSavingLabel: false,
    isDeletingLabel: false,
    createLabel: mockCreateLabel,
    updateLabel: mockUpdateLabel,
    deleteLabel: mockDeleteLabel,
  }),
}))

beforeEach(() => {
  mockQueryState.isLoading = false
  mockQueryState.isError = false
  mockQueryState.labels = []
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe("WorkflowLabelsWorkspace", () => {
  it("renders loading skeleton while fetching", () => {
    mockQueryState.isLoading = true
    render(<WorkflowLabelsWorkspace />)
    expect(screen.getByRole("status", { name: "Loading workflows" })).toBeInTheDocument()
  })

  it("renders error state and retries", async () => {
    const user = userEvent.setup()
    mockQueryState.isError = true
    render(<WorkflowLabelsWorkspace />)
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders empty state and opens create modal", async () => {
    const user = userEvent.setup()
    render(<WorkflowLabelsWorkspace />)
    expect(screen.getByText("No workflow labels created")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Create Label" }))
    expect(screen.getByText("Create Workflow Label")).toBeInTheDocument()
  })

  it("renders labels and allows creating a new label", async () => {
    const user = userEvent.setup()
    mockQueryState.labels = [{ id: "l1", name: "HR", description: "People ops", color: "#3b82f6" }]
    render(<WorkflowLabelsWorkspace />)
    expect(screen.getByText("HR")).toBeInTheDocument()
    expect(screen.getByText("People ops")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "New Label" }))
    await user.type(screen.getByPlaceholderText("e.g. HR Onboarding"), "Payroll")
    await user.click(screen.getByRole("button", { name: "Save Label" }))
    expect(mockCreateLabel).toHaveBeenCalledWith({
      name: "Payroll",
      description: "",
      color: "#3b82f6",
    })
  })
})
