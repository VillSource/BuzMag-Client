// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LeaveTypesTab } from "@/components/people/leave/setup/leave-types-tab"

const mockQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/hooks/use-people-leave-setup", () => ({
  useLeaveTypesQuery: (args: unknown) => mockQuery(args),
  useLeaveTypeMutations: () => ({
    isSaving: false,
    isDeleting: false,
    create: vi.fn(),
    update: vi.fn(),
    activate: vi.fn(),
    deactivate: vi.fn(),
    remove: vi.fn(),
  }),
}))

describe("LeaveTypesTab", () => {
  beforeEach(() => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: { items: [] },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows error state and triggers retry", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      paged: { items: [] },
    })

    render(<LeaveTypesTab />)
    expect(screen.getByText("Could not load leave types")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders leave type rows with Paid/Unpaid, Comp-Off, and Attachment Required tags", () => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            refId: "lt-1",
            code: "SL",
            name: "Sick Leave",
            isActive: true,
            isPaid: true,
            isCompOff: false,
            allowFullDay: true,
            allowHalfDay: true,
            allowHour: false,
            allowNegativeBalance: false,
            requiresAttachment: true,
          },
          {
            refId: "lt-2",
            code: "CO",
            name: "Comp Off",
            isActive: false,
            isPaid: false,
            isCompOff: true,
            allowFullDay: true,
            allowHalfDay: false,
            allowHour: true,
            allowNegativeBalance: true,
            requiresAttachment: false,
          },
        ],
      },
    })

    render(<LeaveTypesTab />)
    expect(screen.getByText("Sick Leave")).toBeInTheDocument()
    expect(screen.getByText("Paid")).toBeInTheDocument()
    expect(screen.getByText("Attachment Required")).toBeInTheDocument()
    expect(screen.getByText("Unpaid")).toBeInTheDocument()
    expect(screen.getByText("Comp-Off")).toBeInTheDocument()
    expect(screen.getByText("Negative OK")).toBeInTheDocument()
  })
})
