// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PositionDetailResponse } from "@/api/generated/types/PositionDetailResponse"
import { PositionDetailContent } from "@/components/organization/positions/position-detail-content"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-org-positions", () => ({
  useOrgPositionReportingChainQuery: () => ({ isLoading: false, isError: false, data: [] }),
  useOrgPositionSubtreeQuery: () => ({ isLoading: false, isError: false, data: [] }),
}))
vi.mock("@/hooks/use-people-reporting", () => ({
  usePeoplePositionIncumbentsQuery: () => ({ isLoading: false, isError: false, data: [] }),
}))

const samplePosition: PositionDetailResponse = {
  refId: "pos-1",
  legalEntityRefId: "le-1",
  legalEntityCode: "ACME",
  legalEntityName: "Acme Corp",
  code: "POS-01",
  title: "VP Engineering",
  intlTitle: "VP Eng",
  job: { refId: "j-1", code: "VP-ENG", name: "VP of Engineering" },
  jobGrade: { refId: "g-1", code: "E1", name: "Executive 1", rankOrder: 1 },
  costCenter: null,
  reportsTo: null,
  dottedLine: null,
  headcount: 2,
  approvalLimit: 50000,
  approvalCurrency: "THB",
  isLeadership: true,
  isActive: true,
  validFrom: "2026-01-01",
  validTo: "2027-12-31",
  createdOnUtc: "2026-01-01T00:00:00Z",
  directReports: [
    {
      refId: "pos-2",
      code: "POS-02",
      title: "Staff Engineer",
      intlTitle: "Staff Eng",
      jobGradeCode: "G6",
      isActive: true,
    },
  ],
}

describe("PositionDetailContent", () => {
  afterEach(cleanup)

  it("renders loading and error retry state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const base = {
      item: undefined,
      onRetry,
      onEdit: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<PositionDetailContent {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()

    rerender(<PositionDetailContent {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders overview details, triggers actions, and switches tabs", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onToggleActive = vi.fn()
    const onDelete = vi.fn()
    const onNavigatePosition = vi.fn()

    render(
      <PositionDetailContent
        item={samplePosition}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
        onNavigatePosition={onNavigatePosition}
      />
    )

    expect(screen.getByText("50000 THB")).toBeInTheDocument()
    expect(screen.getByText("Top-level")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledWith(samplePosition)
    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(onToggleActive).toHaveBeenCalledWith(samplePosition)
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledWith(samplePosition)

    await user.click(screen.getByRole("tab", { name: /Direct/i }))
    expect(screen.getByText("Staff Engineer")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Open" }))
    expect(onNavigatePosition).toHaveBeenCalledWith("pos-2")

    await user.click(screen.getByRole("tab", { name: "Incumbents" }))
    expect(screen.getByText("This position seat is currently vacant.")).toBeInTheDocument()
  })
})
