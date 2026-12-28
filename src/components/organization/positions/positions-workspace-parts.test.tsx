// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PositionsBody,
  PositionsToolbar,
} from "@/components/organization/positions/positions-workspace-parts"

describe("positions-workspace-parts", () => {
  afterEach(cleanup)

  it("renders Clear button when filters are active", async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    render(
      <PositionsToolbar
        legalEntityRefId="all"
        legalEntityOptions={[]}
        keyword="lead"
        orgUnitRefId="all"
        unitOptions={[]}
        jobRefId="all"
        jobOptions={[]}
        jobGradeRefId="all"
        gradeOptions={[]}
        leadershipFilter="all"
        statusFilter="all"
        hasFilters
        onLegalEntityChange={vi.fn()}
        onKeywordChange={vi.fn()}
        onOrgUnitChange={vi.fn()}
        onJobChange={vi.fn()}
        onGradeChange={vi.fn()}
        onLeadershipChange={vi.fn()}
        onStatusChange={vi.fn()}
        onClear={onClear}
      />
    )
    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it("renders loading, error, and empty states in PositionsBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreate = vi.fn()
    const base = {
      items: [],
      onRetry,
      onCreate,
      onInspect: vi.fn(),
      onOpenFullPage: vi.fn(),
      onEdit: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<PositionsBody {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument()

    rerender(<PositionsBody {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<PositionsBody {...base} isLoading={false} isError={false} />)
    await user.click(screen.getByRole("button", { name: "Add position" }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })
})
