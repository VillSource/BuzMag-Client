// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkRelationshipSummaryDto } from "@/api/generated/types/WorkRelationshipSummaryDto"
import { WorkersTable } from "@/components/people/workers/workers-table"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

const sampleWorker = {
  referenceId: "wr-1",
  personRefId: "per-1",
  workerCode: "EMP-001",
  fullName: "Jane Doe",
  primaryWorkEmail: "jane@co.com",
  workerType: "Employee",
  engagementCategory: "FullTimePermanent",
  primaryPositionCode: "SE-1",
  primaryPositionTitle: "Engineer",
  hireDate: "2025-01-01T00:00:00Z",
  currentStatus: "Active",
  statusAsOf: "Active",
} as WorkRelationshipSummaryDto

describe("WorkersTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders desktop table and triggers onInspect on row click", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()

    render(
      <WorkersTable
        items={[sampleWorker]}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onOpenPerson={vi.fn()}
      />
    )

    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("Engineer")).toBeInTheDocument()

    await user.click(screen.getByText("Jane Doe"))
    expect(onInspect).toHaveBeenCalledWith("wr-1")
  })

  it("renders mobile list and triggers onInspect on tap", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onInspect = vi.fn()

    render(
      <WorkersTable
        items={[sampleWorker]}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onOpenPerson={vi.fn()}
      />
    )

    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /JD.*EMP-001/i }))
    expect(onInspect).toHaveBeenCalledWith("wr-1")
  })
})
