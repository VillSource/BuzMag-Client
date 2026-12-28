// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { TeamRosterMatrixView } from "@/components/people/time-attendance/team-roster-matrix-view"

const mockTeamQueries = vi.fn()
const mockRefetchAll = vi.fn()

vi.mock("@/components/people/shared/people-primitives", () => ({
  PeopleLegalEntityFilter: () => <div data-testid="le-filter" />,
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useRosterEntryTypeOptions: () => ({ labelMap: {} }),
}))

vi.mock("@/hooks/use-people-roster", () => ({
  useTeamWeeklyRosterQueries: (args: unknown) => mockTeamQueries(args),
}))

describe("TeamRosterMatrixView", () => {
  beforeEach(() => {
    mockTeamQueries.mockReturnValue({
      rosterByEmployee: new Map(),
      isLoading: false,
      firstError: null,
      refetchAll: mockRefetchAll,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows empty message when no workers match", () => {
    render(
      <TeamRosterMatrixView workerOptions={[]} shiftsById={new Map()} onSelectCell={vi.fn()} />
    )
    expect(screen.getByText("No workers found for the selected Legal Entity.")).toBeInTheDocument()
  })

  it("shows error state and retries all queries", async () => {
    const user = userEvent.setup()
    mockTeamQueries.mockReturnValue({
      rosterByEmployee: new Map(),
      isLoading: false,
      firstError: new Error("Network down"),
      refetchAll: mockRefetchAll,
    })

    render(
      <TeamRosterMatrixView
        workerOptions={[{ value: "emp-1", label: "Alice" } as UnifiedOptionItemDto]}
        shiftsById={new Map()}
        onSelectCell={vi.fn()}
      />
    )
    expect(screen.getByText("Could not load team roster")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetchAll).toHaveBeenCalledTimes(1)
  })

  it("renders shift cells and invokes onSelectCell when clicked", async () => {
    const user = userEvent.setup()
    const onSelectCell = vi.fn()
    const shiftsById = new Map<string, ShiftDefinitionDto>([
      [
        "sh-1",
        {
          refId: "sh-1",
          code: "DAY",
          startTime: "09:00:00",
          endTime: "18:00:00",
          colorHex: "#2563eb",
        } as ShiftDefinitionDto,
      ],
    ])

    render(
      <TeamRosterMatrixView
        workerOptions={[{ value: "emp-1", label: "Alice" } as UnifiedOptionItemDto]}
        shiftsById={shiftsById}
        onSelectCell={onSelectCell}
      />
    )

    expect(screen.getByText("Alice")).toBeInTheDocument()
    const plusButtons = screen.getAllByRole("button", { name: "+" })
    await user.click(plusButtons[0])
    expect(onSelectCell).toHaveBeenCalledWith("emp-1", "Alice", expect.any(String), undefined)
  })
})
