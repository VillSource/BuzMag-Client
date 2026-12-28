// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import { WorkerDetailContent } from "@/components/people/workers/worker-detail-content"

const mockNavigate = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/components/people/workers/worker-positions-tab", () => ({
  WorkerPositionsTab: () => <div data-testid="positions-tab" />,
}))

vi.mock("@/components/people/workers/worker-costing-tab", () => ({
  WorkerCostingTab: () => <div data-testid="costing-tab" />,
}))

vi.mock("@/components/people/workers/worker-schedule-tab", () => ({
  WorkerScheduleTab: () => <div data-testid="schedule-tab" />,
}))

vi.mock("@/components/people/workers/worker-leave-tab", () => ({
  WorkerLeaveTab: () => <div data-testid="leave-tab" />,
}))

const worker = {
  referenceId: "wr-1",
  personRefId: "per-1",
  legalEntityRefId: "le-1",
  workerCode: "EMP-001",
  fullName: "Jane Doe",
  internationalFullName: "Jane Doe",
  primaryWorkEmail: "jane@co.com",
  workerType: "Employee",
  engagementCategory: "FullTimePermanent",
  currentStatus: "Active",
  isPrimaryRelationship: true,
  originalHireDate: "2025-01-01T00:00:00Z",
  hireDate: "2025-01-01T00:00:00Z",
  probationEndDate: null,
  expectedEndDate: null,
  noticePeriodDays: 30,
  terminationDate: null,
  terminationCategory: null,
  statusPeriods: [
    {
      referenceId: "sp-1",
      status: "Active",
      engagementCategory: "FullTimePermanent",
      effectiveFrom: "2025-01-01T00:00:00Z",
      effectiveTo: null,
    },
  ],
} as WorkRelationshipDetailDto

describe("WorkerDetailContent", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <WorkerDetailContent
        item={undefined}
        isLoading={false}
        isError
        onRetry={onRetry}
        onEditTerms={vi.fn()}
        onTriggerLifecycle={vi.fn()}
      />
    )
    expect(screen.getByText("Could not load work relationship")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders worker overview, navigates to person & transactions, and switches tabs", async () => {
    const user = userEvent.setup()
    const onEditTerms = vi.fn()

    render(
      <WorkerDetailContent
        item={worker}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEditTerms={onEditTerms}
        onTriggerLifecycle={vi.fn()}
      />
    )

    expect(screen.getByText("30 days")).toBeInTheDocument()
    expect(screen.getByText("Status Periods (1)")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /edit terms/i }))
    expect(onEditTerms).toHaveBeenCalledWith(worker)

    await user.click(screen.getByRole("button", { name: /person profile/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/persons/$refId",
      params: { refId: "per-1" },
    })

    await user.click(screen.getByRole("button", { name: /transactions/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/transactions",
      search: { workRelationshipRefId: "wr-1" },
    })

    await user.click(screen.getByRole("tab", { name: "Positions" }))
    expect(screen.getByTestId("positions-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Costing" }))
    expect(screen.getByTestId("costing-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Schedule" }))
    expect(screen.getByTestId("schedule-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Leave" }))
    expect(screen.getByTestId("leave-tab")).toBeInTheDocument()
  })
})
