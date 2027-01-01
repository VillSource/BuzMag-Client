// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import userEvent from "@testing-library/user-event"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkflowDefinitionsWorkspace } from "./definitions-workspace"

const mockNavigate = vi.fn()
const saveDefinition = vi.fn()
vi.mock("@/lib/workflows/workflow-id-factory", () => ({
  generateUniqueWorkflowId: async () => "wf-copy",
}))
const mockToastAdd = vi.fn()
const mockImportJson = vi.fn().mockResolvedValue({ definitionId: "imported-1" })

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: (args: unknown) => mockToastAdd(args) },
}))

vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionsList: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      totalCount: 1,
      items: [{ id: "1", definitionId: "def-1", name: "Alpha Flow", isReadonly: true, version: 1 }],
    },
  }),
  useWorkflowDefinitionMutations: () => ({
    isSaving: false,
    isMutatingList: false,
    isRunningWorkflow: false,
    saveDefinition,
    publishDefinition: vi.fn(),
    retractDefinition: vi.fn(),
    deleteDefinition: vi.fn().mockResolvedValue(undefined),
    bulkPublishDefinitions: vi.fn().mockResolvedValue(undefined),
    bulkRetractDefinitions: vi.fn().mockResolvedValue(undefined),
    bulkDeleteDefinitions: vi.fn().mockResolvedValue(undefined),
    exportDefinition: vi.fn(),
    importWorkflowJson: mockImportJson,
    runWorkflow: vi.fn(),
  }),
  useWorkflowDefinitionDetail: (id: string | null) => ({
    data:
      id === "def-1"
        ? {
            id: "1",
            definitionId: id,
            name: "Alpha Flow",
            isReadonly: true,
            isSystem: true,
            root: { type: "Elsa.Flowchart", activities: [{ id: "Start" }] },
          }
        : undefined,
  }),
  useWorkflowDefinitionVersions: () => ({ data: [] }),
}))

vi.mock("@/hooks/use-workflow-labels", () => ({
  useWorkflowLabelsQuery: () => ({ labels: [] }),
  useDefinitionLabelsQuery: () => ({ labelIds: [] }),
  useWorkflowLabelMutations: () => ({
    assignDefinitionLabels: vi.fn(),
    isAssigningLabels: false,
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
})

describe("WorkflowDefinitionsWorkspace", () => {
  it("clones a read-only system workflow directly from its row menu", async () => {
    const user = userEvent.setup()
    render(<WorkflowDefinitionsWorkspace />)
    await user.click(screen.getByRole("button", { name: "Workflow actions" }))
    await user.click(await screen.findByRole("menuitem", { name: "Clone workflow" }))
    expect(await screen.findByDisplayValue("Copy of Alpha Flow")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Clone & Open Studio" }))
    expect(saveDefinition).toHaveBeenCalledWith({
      model: expect.objectContaining({
        definitionId: "wf-copy",
        isReadonly: false,
        isSystem: false,
        isPublished: false,
        root: { type: "Elsa.Flowchart", activities: [{ id: "Start" }] },
      }),
      publish: false,
    })
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/workflows/definitions/$definitionId",
      params: { definitionId: "wf-copy" },
    })
  })

  it("renders list items and imports invalid JSON with error toast", async () => {
    const { container } = render(<WorkflowDefinitionsWorkspace />)
    expect(screen.getByText("Alpha Flow")).toBeInTheDocument()

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const badFile = { text: async () => "not-json" } as File
    fireEvent.change(fileInput, { target: { files: [badFile] } })

    await waitFor(() => {
      expect(mockToastAdd).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error", title: "Invalid JSON file" })
      )
    })
  })
})
