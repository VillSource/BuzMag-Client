// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveCalculationResultDto } from "@/api/generated/types/LeaveCalculationResultDto"
import { LeavePreviewCard } from "@/components/people/leave/requests/leave-preview-card"

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveUnitTypeOptions: () => ({ labelMap: new Map([["DAY", "days"]]) }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (map: Map<string, string>, key: string) => map.get(key) ?? key,
  useEffectiveDayTypeOptions: () => ({
    labelMap: new Map([
      ["WORKDAY", "Workday"],
      ["HOLIDAY", "Holiday"],
    ]),
  }),
}))

function createPreview(overrides?: Partial<LeaveCalculationResultDto>): LeaveCalculationResultDto {
  return {
    availableBalance: 10,
    totalUnits: 2,
    unitType: "DAY",
    hasOverlap: false,
    hasSufficientBalance: true,
    validationErrors: [],
    days: [
      {
        date: "2026-06-01",
        resolvedDayType: "WORKDAY",
        wasCounted: true,
        deductedUnits: 1,
      },
      {
        date: "2026-06-02",
        resolvedDayType: "HOLIDAY",
        wasCounted: false,
        deductedUnits: 0,
      },
    ],
    ...overrides,
  } as LeaveCalculationResultDto
}

describe("LeavePreviewCard", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders nothing when idle with no preview or error", () => {
    const { container } = render(<LeavePreviewCard preview={null} isLoading={false} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders loading indicator while calculating", () => {
    render(<LeavePreviewCard preview={null} isLoading />)
    expect(
      screen.getByText("Calculating leave days, holidays, and balance impact...")
    ).toBeInTheDocument()
  })

  it("renders error banner when errorMessage is provided", () => {
    render(
      <LeavePreviewCard
        preview={null}
        isLoading={false}
        errorMessage="End date must be on or after start date."
      />
    )
    expect(screen.getByText("End date must be on or after start date.")).toBeInTheDocument()
  })

  it("renders balance math, day breakdown, and conflict warnings", () => {
    render(
      <LeavePreviewCard
        isLoading={false}
        preview={createPreview({
          hasOverlap: true,
          hasSufficientBalance: false,
          validationErrors: ["Notice period not met"],
        })}
      />
    )

    expect(screen.getByText("Live Leave Calculation")).toBeInTheDocument()
    expect(
      screen.getByText("Warning: overlaps with an existing leave request.")
    ).toBeInTheDocument()
    expect(screen.getByText("Insufficient leave balance for this request.")).toBeInTheDocument()
    expect(screen.getByText("Notice period not met")).toBeInTheDocument()
    expect(screen.getByText(/06-01 · Workday \(-1\)/)).toBeInTheDocument()
    expect(screen.getByText(/06-02 · Holiday \(0\)/)).toBeInTheDocument()
  })
})
