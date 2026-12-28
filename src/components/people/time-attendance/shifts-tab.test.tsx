// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ShiftsTab } from "@/components/people/time-attendance/shifts-tab"

const mockQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/hooks/use-people-shifts", () => ({
  useShiftDefinitionsQuery: () => mockQuery(),
  useShiftDefinitionMutations: () => ({
    isSaving: false,
    isDeleting: false,
    createShift: vi.fn(),
    updateShift: vi.fn(),
    activateShift: vi.fn(),
    deactivateShift: vi.fn(),
    deleteShift: vi.fn(),
  }),
}))

describe("ShiftsTab", () => {
  beforeEach(() => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and triggers retry", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
    })

    render(<ShiftsTab />)
    expect(screen.getByText("Could not load shift definitions")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders shift card with overnight +1d badge and half-day split info", () => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            refId: "sh-1",
            code: "NGT-01",
            name: "Night Shift",
            startTime: "22:00:00",
            endTime: "06:00:00",
            breakMinutes: 60,
            expectedWorkMinutes: 420,
            crossesMidnight: true,
            firstHalfEndTime: "02:00:00",
            secondHalfStartTime: "03:00:00",
            colorHex: "#1e293b",
            isActive: true,
          },
        ],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 1,
        hasPrevious: false,
        hasNext: false,
      },
    })

    render(<ShiftsTab />)
    expect(screen.getByText("Night Shift")).toBeInTheDocument()
    expect(screen.getByText("+1d")).toBeInTheDocument()
    expect(screen.getByText(/Half-day split:/i)).toBeInTheDocument()
  })
})
