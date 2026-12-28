// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobGradesTab } from "@/components/organization/jobs/job-grades-tab"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/hooks/use-org-job-catalogs", () => ({
  useOrgJobGradesQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [
        { refId: "g-1", code: "G5", name: "Grade 5", intlName: "G5", rankOrder: 5, isActive: true },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  useOrgJobGradeDetailQuery: () => ({ data: undefined }),
  useOrgJobGradeMutations: () => ({
    createGrade: vi.fn(),
    updateGrade: vi.fn(),
    deleteGrade: vi.fn(),
    activateGrade: vi.fn(),
    deactivateGrade: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/jobs/job-grade-form-modal", () => ({
  JobGradeFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="grade-form-modal" /> : null,
}))

describe("JobGradesTab", () => {
  afterEach(cleanup)

  it("renders grades table and opens create modal", async () => {
    const user = userEvent.setup()
    render(<JobGradesTab />)
    expect(screen.getByText("Grade 5")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add grade" }))
    expect(screen.getByTestId("grade-form-modal")).toBeInTheDocument()
  })
})
