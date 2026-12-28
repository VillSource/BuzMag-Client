// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  JobArchitectureDetailPage,
  JobDetailView,
} from "@/components/organization/jobs/job-architecture-detail-page"

const mockNavigate = vi.fn()
const mockDeleteJob = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }))
vi.mock("@/hooks/use-org-jobs", () => ({
  useOrgJobDetailQuery: () => ({
    data: {
      refId: "j-1",
      code: "SWE-SR",
      name: "Senior Engineer",
      intlName: "Sr Eng",
      isActive: true,
      jobGrade: { refId: "g-1", code: "G5", name: "Grade 5" },
      family: { refId: "f-1", name: "Engineering" },
      createdOnUtc: "2026-01-01T00:00:00Z",
      lastModifiedOnUtc: "2026-01-02T00:00:00Z",
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgJobMutations: () => ({
    createJob: vi.fn(),
    updateJob: vi.fn(),
    deleteJob: mockDeleteJob,
    activateJob: vi.fn(),
    deactivateJob: vi.fn(),
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/jobs/job-form-modal", () => ({
  JobFormModal: () => null,
}))
vi.mock("@/components/organization/jobs/job-catalog-detail-views", () => ({
  FamilyDetailView: () => <div data-testid="family-view" />,
  GradeDetailView: () => <div data-testid="grade-view" />,
  UnitTypeDetailView: () => <div data-testid="unit-type-view" />,
}))

describe("job-architecture-detail-page", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDeleteJob.mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it("renders JobDetailView and confirms deletion", async () => {
    const user = userEvent.setup()
    render(<JobDetailView refId="j-1" />)
    expect(screen.getByRole("heading", { name: "Senior Engineer" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Delete" }))
    const deleteBtns = screen.getAllByRole("button", { name: "Delete" })
    await user.click(deleteBtns[deleteBtns.length - 1])

    await waitFor(() => {
      expect(mockDeleteJob).toHaveBeenCalledWith("j-1")
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/jobs" })
    })
  })

  it("dispatches kind variants in JobArchitectureDetailPage", () => {
    const { rerender } = render(<JobArchitectureDetailPage kind="families" refId="1" />)
    expect(screen.getByTestId("family-view")).toBeInTheDocument()

    rerender(<JobArchitectureDetailPage kind="grades" refId="1" />)
    expect(screen.getByTestId("grade-view")).toBeInTheDocument()

    rerender(<JobArchitectureDetailPage kind="unit-types" refId="1" />)
    expect(screen.getByTestId("unit-type-view")).toBeInTheDocument()

    rerender(<JobArchitectureDetailPage kind="jobs" refId="1" />)
    expect(screen.getByRole("heading", { name: "Senior Engineer" })).toBeInTheDocument()
  })
})
