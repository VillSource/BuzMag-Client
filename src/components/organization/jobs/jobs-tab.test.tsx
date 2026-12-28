// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobsTab } from "@/components/organization/jobs/jobs-tab"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgJobFamilyOptions: () => ({ options: [] }),
  useOrgJobGradeOptions: () => ({ options: [] }),
}))
vi.mock("@/hooks/use-org-jobs", () => ({
  useOrgJobsQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [
        {
          refId: "j-1",
          code: "SWE",
          name: "Software Engineer",
          intlName: "SWE",
          jobGradeCode: "G5",
          jobGradeRankOrder: 5,
          isActive: true,
        },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  useOrgJobDetailQuery: () => ({ data: undefined }),
  useOrgJobMutations: () => ({
    createJob: vi.fn(),
    updateJob: vi.fn(),
    deleteJob: vi.fn(),
    activateJob: vi.fn(),
    deactivateJob: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/jobs/job-form-modal", () => ({
  JobFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="job-form-modal" /> : null,
}))

describe("JobsTab", () => {
  afterEach(cleanup)

  it("renders jobs list and opens create modal", async () => {
    const user = userEvent.setup()
    render(<JobsTab />)
    expect(screen.getByText("Software Engineer")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add job" }))
    expect(screen.getByTestId("job-form-modal")).toBeInTheDocument()
  })
})
