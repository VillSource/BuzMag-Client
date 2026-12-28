// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { HolidayCalendarSelect } from "./holiday-calendar-select"

const mockUseIsMobile = vi.fn<() => boolean>()
const mockLookupHook = vi.fn()
const mockRefetch = vi.fn()
const mockFetchNextPage = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

vi.mock("@/hooks/use-master-data-options", () => ({
  useMasterDataLookupInfiniteOptions: (...args: unknown[]) => mockLookupHook(...args),
}))

const CALENDARS: UnifiedOptionItemDto[] = [
  { value: "cal-us", label: "US Federal Holidays", metadata: { countryCode: "US" } },
  { value: "cal-none", label: "Global Holidays", metadata: { countryCode: 123 } },
  { value: "cal-empty", label: "Custom Calendar" },
]

class MockIntersectionObserver {
  public observe = vi.fn()
  public unobserve = vi.fn()
  public disconnect = vi.fn()
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver)
  mockUseIsMobile.mockReturnValue(false)
  mockRefetch.mockClear()
  mockFetchNextPage.mockClear()
  mockLookupHook.mockReturnValue({
    options: CALENDARS,
    isLoading: false,
    isFetching: false,
    isError: false,
    hasNextPage: true,
    isFetchingNextPage: false,
    totalCount: 3,
    refetch: mockRefetch,
    fetchNextPage: mockFetchNextPage,
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("HolidayCalendarSelect", () => {
  it("queries holidayCalendars with default filters and pageSize 30", () => {
    render(<HolidayCalendarSelect value={null} onChange={vi.fn()} />)

    expect(mockLookupHook).toHaveBeenCalledWith("holidayCalendars", {
      keyword: "",
      filters: {
        IsActive: true,
        CountryCode: undefined,
        IsSystemTemplate: undefined,
      },
      pageSize: 30,
    })
  })

  it("maps activeOnly=false, empty countryCode, and isSystemTemplate into filters", () => {
    render(
      <HolidayCalendarSelect
        value={null}
        onChange={vi.fn()}
        activeOnly={false}
        countryCode=""
        isSystemTemplate
      />
    )

    expect(mockLookupHook).toHaveBeenCalledWith("holidayCalendars", {
      keyword: "",
      filters: {
        IsActive: undefined,
        CountryCode: undefined,
        IsSystemTemplate: true,
      },
      pageSize: 30,
    })
  })

  it("renders country flag only when metadata.countryCode is a string and handles search/select/loadMore", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<HolidayCalendarSelect value={null} onChange={onChange} countryCode="US" />)

    await user.click(screen.getByRole("button", { name: "Holiday Calendar" }))

    const usOption = await screen.findByRole("button", { name: /US Federal Holidays/ })
    expect(usOption.querySelector("svg[aria-hidden='true']")).toBeInTheDocument()

    const noMetaOption = screen.getByRole("button", { name: /Custom Calendar/ })
    // CheckIcon wrapper exists, no extra flag svg wrapper
    expect(noMetaOption.querySelectorAll("svg")).toHaveLength(0)

    await user.click(screen.getByRole("button", { name: "Load more" }))
    expect(mockFetchNextPage).toHaveBeenCalledTimes(1)

    const search = screen.getByPlaceholderText("Search holiday calendars...")
    await user.type(search, "fed")
    expect(mockLookupHook).toHaveBeenLastCalledWith(
      "holidayCalendars",
      expect.objectContaining({ keyword: "fed" })
    )

    await user.click(usOption)
    expect(onChange).toHaveBeenCalledWith("cal-us", CALENDARS[0])
  })

  it("calls refetch on Retry when query errors", async () => {
    mockLookupHook.mockReturnValue({
      options: [],
      isLoading: false,
      isFetching: false,
      isError: true,
      hasNextPage: false,
      isFetchingNextPage: false,
      totalCount: 0,
      refetch: mockRefetch,
      fetchNextPage: mockFetchNextPage,
    })
    const user = userEvent.setup()
    render(<HolidayCalendarSelect value={null} onChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Holiday Calendar" }))
    await user.click(await screen.findByRole("button", { name: "Retry" }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})
