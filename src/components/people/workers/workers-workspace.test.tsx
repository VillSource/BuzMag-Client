// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkersWorkspace } from "@/components/people/workers/workers-workspace"

const mockNavigate = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
  useOrgPositionLookupOptions: () => ({ options: [] }),
  useOrgCostCenterOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeoplePersonOptions: () => ({ options: [] }),
  usePeopleWorkerTypeOptions: () => ({ options: [] }),
  usePeopleEngagementCategoryOptions: () => ({ options: [] }),
  usePeopleRelationshipStatusOptions: () => ({ options: [] }),
  usePeopleTaxBranchOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-workers", () => ({
  usePeopleWorkersQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 0,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  usePeopleWorkerDetailQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  usePeopleWorkerMutations: () => ({
    isHiring: false,
    isUpdatingTerms: false,
    isTransitionPending: false,
    hireWorker: vi.fn(),
    updateTerms: vi.fn(),
  }),
}))

describe("WorkersWorkspace", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders empty state and opens Hire modal immediately when initialHirePersonRefId is given", async () => {
    const user = userEvent.setup()
    render(<WorkersWorkspace initialHirePersonRefId="per-42" />)

    expect(screen.getByText("Hire worker into legal entity")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/workers",
      replace: true,
    })
  })
})
