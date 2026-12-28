// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ScheduleTemplatesTab } from "@/components/people/time-attendance/schedule-templates-tab"

const mockQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useScheduleModeOptions: () => ({ selectOptions: [], labelMap: {} }),
  useHolidayBehaviorOptions: () => ({ selectOptions: [], labelMap: {} }),
}))

vi.mock("@/hooks/use-people-shifts", () => ({
  useShiftDefinitionsQuery: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-people-schedules", () => ({
  useWorkScheduleTemplatesQuery: () => mockQuery(),
  useWorkScheduleTemplateDetailQuery: () => ({ isLoading: false, data: undefined }),
  useWorkScheduleTemplateMutations: () => ({
    isSaving: false,
    isSavingPattern: false,
    isDeleting: false,
    createTemplate: vi.fn(),
    updateTemplate: vi.fn(),
    activateTemplate: vi.fn(),
    deactivateTemplate: vi.fn(),
    deleteTemplate: vi.fn(),
    replacePatternDays: vi.fn(),
  }),
}))

describe("ScheduleTemplatesTab", () => {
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

    render(<ScheduleTemplatesTab />)
    expect(screen.getByText("Could not load work schedule templates")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders template rows and opens New Template modal", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            refId: "tpl-1",
            code: "OFF-5D",
            name: "Office 5 Days",
            scheduleMode: "FIXED_WEEKLY",
            holidayBehavior: "AUTO_OFF",
            cycleLengthDays: null,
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

    render(<ScheduleTemplatesTab />)
    expect(screen.getByText("Office 5 Days")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /new template/i }))
    expect(screen.getByText("New Work Schedule Template")).toBeInTheDocument()
  })
})
