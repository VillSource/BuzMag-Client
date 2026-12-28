// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkflowInstancesWorkspace } from "./instances-workspace"

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionsList: () => ({
    paged: { items: [{ definitionId: "def-1", name: "Email Blast" }] },
  }),
}))

vi.mock("@/hooks/use-workflow-instances", () => ({
  useWorkflowInstancesList: () => ({
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    paged: {
      totalCount: 1,
      items: [{ id: "inst-1", definitionId: "def-1", status: "Finished", version: 1 }],
    },
  }),
  useWorkflowInstanceMutations: () => ({
    isMutatingInstance: false,
    cancelInstance: vi.fn().mockResolvedValue(undefined),
    exportInstance: vi.fn().mockResolvedValue(undefined),
    deleteInstance: vi.fn().mockResolvedValue(undefined),
    bulkCancelInstances: vi.fn().mockResolvedValue(undefined),
    bulkDeleteInstances: vi.fn().mockResolvedValue(undefined),
  }),
}))

afterEach(() => {
  cleanup()
})

describe("WorkflowInstancesWorkspace", () => {
  it("renders header, toolbar, and resolved definition title for instances", () => {
    render(<WorkflowInstancesWorkspace />)
    expect(
      screen.getByRole("heading", { name: "Running & Executed Workflows" })
    ).toBeInTheDocument()
    expect(screen.getByText("Email Blast")).toBeInTheDocument()
  })
})
