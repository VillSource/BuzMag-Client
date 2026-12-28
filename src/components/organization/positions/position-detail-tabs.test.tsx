// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PositionIncumbentsTab,
  PositionNodeList,
  PositionReportingChainTab,
  PositionSubtreeTab,
} from "@/components/organization/positions/position-detail-tabs"

const mockNavigate = vi.fn()
const mockChain = vi.fn()
const mockSubtree = vi.fn()
const mockIncumbents = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }))
vi.mock("@/hooks/use-org-positions", () => ({
  useOrgPositionReportingChainQuery: (id: string) => mockChain(id),
  useOrgPositionSubtreeQuery: (id: string) => mockSubtree(id),
}))
vi.mock("@/hooks/use-people-reporting", () => ({
  usePeoplePositionIncumbentsQuery: (...args: unknown[]) => mockIncumbents(...args),
}))

describe("position-detail-tabs", () => {
  afterEach(cleanup)

  it("renders PositionNodeList empty state and node selection", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const { rerender } = render(<PositionNodeList nodes={[]} emptyText="Nothing here" />)
    expect(screen.getByText("Nothing here")).toBeInTheDocument()

    rerender(
      <PositionNodeList
        nodes={[
          {
            refId: "p-2",
            code: "P2",
            title: "Director",
            intlTitle: "Dir",
            jobGradeCode: "G8",
            isActive: true,
          },
        ]}
        emptyText="Nothing"
        onSelect={onSelect}
      />
    )
    await user.click(screen.getByRole("button", { name: "Open" }))
    expect(onSelect).toHaveBeenCalledWith("p-2")
  })

  it("renders reporting chain and subtree error retry states", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockChain.mockReturnValue({ isLoading: false, isError: true, refetch })
    mockSubtree.mockReturnValue({ isLoading: false, isError: false, data: [] })

    render(
      <>
        <PositionReportingChainTab refId="p-1" />
        <PositionSubtreeTab refId="p-1" />
      </>
    )

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
    expect(
      screen.getByText("No subordinate positions report under this position.")
    ).toBeInTheDocument()
  })

  it("renders PositionIncumbentsTab workers and navigates to worker detail", async () => {
    const user = userEvent.setup()
    mockIncumbents.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [
        {
          positionAssignmentRefId: "pa-1",
          assignmentType: "Primary",
          ftePercentage: 100,
          effectiveFrom: "2026-01-01",
          worker: {
            workRelationshipRefId: "wr-9",
            workerCode: "EMP-09",
            fullName: "Jane Doe",
            primaryWorkEmail: "jane@acme.example",
            status: "Active",
          },
        },
      ],
    })

    render(<PositionIncumbentsTab refId="p-1" />)
    expect(screen.getByText("1 occupying worker")).toBeInTheDocument()
    expect(screen.getByText("Jane Doe")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open worker" }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/workers/$refId",
      params: { refId: "wr-9" },
    })
  })
})
