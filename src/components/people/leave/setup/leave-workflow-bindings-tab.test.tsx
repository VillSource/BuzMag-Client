// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LeaveWorkflowBindingsTab } from "@/components/people/leave/setup/leave-workflow-bindings-tab"

const mockQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleTaxBranchOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionsList: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({ selectOptions: [] }),
}))

vi.mock("@/hooks/use-people-leave-setup", () => ({
  useLeaveWorkflowBindingsQuery: () => mockQuery(),
  useLeaveTypesQuery: () => ({ paged: { items: [{ refId: "lt-1", name: "Annual Leave" }] } }),
  useLeaveWorkflowBindingMutations: () => ({
    isSaving: false,
    isDeleting: false,
    create: vi.fn(),
    update: vi.fn(),
    activate: vi.fn(),
    deactivate: vi.fn(),
    remove: vi.fn(),
  }),
}))

describe("LeaveWorkflowBindingsTab", () => {
  beforeEach(() => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: { items: [] },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and triggers retry", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      paged: { items: [] },
    })

    render(<LeaveWorkflowBindingsTab />)
    expect(screen.getByText("Could not load workflow bindings")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders binding rows with leave type resolution and Priority badge", () => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            refId: "bnd-1",
            triggerKey: "Leave.RequestSubmitted",
            leaveTypeRefId: "lt-1",
            workflowDefinitionId: "wf-123",
            priority: 5,
            isActive: true,
          },
        ],
      },
    })

    render(<LeaveWorkflowBindingsTab />)
    expect(screen.getByText("Leave.RequestSubmitted")).toBeInTheDocument()
    expect(screen.getByText("Priority 5")).toBeInTheDocument()
    expect(screen.getByText("Annual Leave")).toBeInTheDocument()
    expect(screen.getByText("wf-123")).toBeInTheDocument()
  })
})
