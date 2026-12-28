// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { JobFamiliesTab } from "@/components/organization/jobs/job-families-tab"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/hooks/use-org-job-catalogs", () => ({
  useOrgJobFamiliesQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [{ refId: "f-1", code: "ENG", name: "Engineering", intlName: "Eng", isActive: true }],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  useOrgJobFamilyDetailQuery: () => ({ data: undefined }),
  useOrgJobFamilyMutations: () => ({
    createFamily: vi.fn(),
    updateFamily: vi.fn(),
    deleteFamily: vi.fn(),
    activateFamily: vi.fn(),
    deactivateFamily: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/jobs/job-family-form-modal", () => ({
  JobFamilyFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="family-form-modal" /> : null,
}))

describe("JobFamiliesTab", () => {
  afterEach(cleanup)

  it("renders list row and opens create modal", async () => {
    const user = userEvent.setup()
    render(<JobFamiliesTab />)
    expect(screen.getByText("Engineering")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add family" }))
    expect(screen.getByTestId("family-form-modal")).toBeInTheDocument()
  })
})
