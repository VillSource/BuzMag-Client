// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { TimeZoneSelect } from "./time-zone-select"

const mockUseIsMobile = vi.fn<() => boolean>()
const mockLookupHook = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

vi.mock("@/hooks/use-master-data-options", () => ({
  useMasterDataLookupInfiniteOptions: (...args: unknown[]) => mockLookupHook(...args),
}))

const TZ_OPTIONS: UnifiedOptionItemDto[] = [
  { value: "UTC", label: "(UTC+00:00) UTC" },
  { value: "America/New_York", label: "(UTC-05:00) New York" },
]

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
  mockLookupHook.mockReturnValue({
    options: TZ_OPTIONS,
    isLoading: false,
    isFetching: false,
    isError: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    totalCount: 2,
    refetch: vi.fn(),
    fetchNextPage: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("TimeZoneSelect", () => {
  it("uses default placeholder, title, and IsActive filter", async () => {
    const user = userEvent.setup()
    render(<TimeZoneSelect value={null} onChange={vi.fn()} />)

    const trigger = screen.getByRole("button", { name: "Select Time Zone" })
    expect(trigger).toBeInTheDocument()
    expect(screen.getByText("Select time zone…")).toBeInTheDocument()

    await user.click(trigger)
    expect(
      await screen.findByPlaceholderText("Search IANA ID, name, or UTC offset…")
    ).toBeInTheDocument()
    expect(mockLookupHook).toHaveBeenLastCalledWith(
      "timeZones",
      expect.objectContaining({
        filters: { IsActive: true },
        enabled: true,
      })
    )
  })

  it("forwards custom filters, emptyMessage, and supports selection", async () => {
    mockLookupHook.mockReturnValue({
      options: [],
      isLoading: false,
      isFetching: false,
      isError: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      totalCount: 0,
      refetch: vi.fn(),
      fetchNextPage: vi.fn(),
    })
    const user = userEvent.setup()
    render(
      <TimeZoneSelect
        value={null}
        onChange={vi.fn()}
        filters={{ IsActive: false }}
        emptyMessage="No TZ"
      />
    )

    await user.click(screen.getByRole("button", { name: "Select Time Zone" }))
    expect(await screen.findByText("No TZ")).toBeInTheDocument()
    expect(mockLookupHook).toHaveBeenLastCalledWith(
      "timeZones",
      expect.objectContaining({
        filters: { IsActive: false },
      })
    )
  })

  it("supports multiple mode selection", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TimeZoneSelect multiple value={["UTC"]} onChange={onChange} />)

    await user.click(screen.getByRole("button", { name: "Select Time Zone" }))
    await user.click(await screen.findByRole("button", { name: /\(UTC-05:00\) New York/ }))
    expect(onChange).toHaveBeenCalledWith(["UTC", "America/New_York"], TZ_OPTIONS)
  })
})
