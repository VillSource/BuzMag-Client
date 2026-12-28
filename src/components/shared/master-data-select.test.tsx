// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { MasterDataEnumSelect, MasterDataLookupSelect } from "./master-data-select"

const mockUseIsMobile = vi.fn<() => boolean>()
const mockEnumHook = vi.fn()
const mockLookupHook = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

vi.mock("@/hooks/use-master-data-options", () => ({
  useMasterDataEnumOptions: (...args: unknown[]) => mockEnumHook(...args),
  useMasterDataLookupInfiniteOptions: (...args: unknown[]) => mockLookupHook(...args),
}))

const COUNTRY_OPTIONS: UnifiedOptionItemDto[] = [
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
]

const mockRefetch = vi.fn()
const mockFetchNextPage = vi.fn()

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
  mockEnumHook.mockReturnValue({
    options: COUNTRY_OPTIONS,
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: mockRefetch,
  })
  mockLookupHook.mockReturnValue({
    options: COUNTRY_OPTIONS,
    isLoading: false,
    isFetching: false,
    isError: false,
    hasNextPage: true,
    isFetchingNextPage: false,
    totalCount: 50,
    refetch: mockRefetch,
    fetchNextPage: mockFetchNextPage,
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("MasterDataEnumSelect", () => {
  it("stays lazy until opened when value is empty, then enables query", async () => {
    const user = userEvent.setup()
    render(<MasterDataEnumSelect enumKey="gender" value={null} onChange={vi.fn()} title="Gender" />)

    expect(mockEnumHook).toHaveBeenLastCalledWith("gender", { enabled: false })

    await user.click(screen.getByRole("button", { name: "Gender" }))
    expect(mockEnumHook).toHaveBeenLastCalledWith("gender", { enabled: true })
  })

  it("enables query immediately when value is pre-populated and respects enabled=false", () => {
    const { rerender } = render(
      <MasterDataEnumSelect enumKey="gender" value="US" onChange={vi.fn()} title="Gender" />
    )
    expect(mockEnumHook).toHaveBeenLastCalledWith("gender", { enabled: true })

    rerender(
      <MasterDataEnumSelect
        enumKey="gender"
        value="US"
        enabled={false}
        onChange={vi.fn()}
        title="Gender"
      />
    )
    expect(mockEnumHook).toHaveBeenLastCalledWith("gender", { enabled: false })
  })

  it("supports multiple mode and calls refetch on Retry", async () => {
    mockEnumHook.mockReturnValue({
      options: [],
      isLoading: false,
      isFetching: false,
      isError: true,
      refetch: mockRefetch,
    })
    const user = userEvent.setup()
    render(
      <MasterDataEnumSelect
        enumKey="gender"
        multiple
        value={["US"]}
        onChange={vi.fn()}
        title="Genders"
      />
    )

    expect(mockEnumHook).toHaveBeenLastCalledWith("gender", { enabled: true })
    await user.click(screen.getByRole("button", { name: "Genders" }))
    await user.click(await screen.findByRole("button", { name: "Retry" }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})

describe("MasterDataLookupSelect", () => {
  it("stays lazy until opened, renders country flags, searches remotely, and loads more", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <MasterDataLookupSelect
        lookupKey="countries"
        value={null}
        onChange={onChange}
        filters={{ IsActive: true }}
        pageSize={25}
        title="Country"
      />
    )

    expect(mockLookupHook).toHaveBeenLastCalledWith("countries", {
      keyword: "",
      filters: { IsActive: true },
      pageSize: 25,
      enabled: false,
    })

    await user.click(screen.getByRole("button", { name: "Country" }))
    expect(mockLookupHook).toHaveBeenLastCalledWith("countries", {
      keyword: "",
      filters: { IsActive: true },
      pageSize: 25,
      enabled: true,
    })

    const usBtn = await screen.findByRole("button", { name: /United States/ })
    expect(usBtn.querySelector("svg[aria-hidden='true']")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Load more" }))
    expect(mockFetchNextPage).toHaveBeenCalledTimes(1)

    const search = screen.getByPlaceholderText("Search options…")
    await user.type(search, "uk")
    expect(mockLookupHook).toHaveBeenLastCalledWith(
      "countries",
      expect.objectContaining({ keyword: "uk", enabled: true })
    )
  })

  it("renders selected flag prefix for currency/language/country and omits prefix for timeZones", () => {
    const { container, rerender } = render(
      <MasterDataLookupSelect
        lookupKey="currencies"
        value="USD"
        onChange={vi.fn()}
        title="Currency"
      />
    )
    expect(container.querySelector("svg[aria-hidden='true']")).toBeInTheDocument()

    rerender(
      <MasterDataLookupSelect
        lookupKey="timeZones"
        value="UTC"
        onChange={vi.fn()}
        title="Time Zone"
      />
    )
    // Only the chevron icon exists in the trigger for non-flag lookups
    const triggerText = screen.getByText("UTC")
    expect(triggerText.parentElement?.querySelector("svg")).toBeNull()
  })

  it("calls refetch when Retry is clicked on error state", async () => {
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
    render(
      <MasterDataLookupSelect
        lookupKey="countries"
        value={null}
        onChange={vi.fn()}
        title="Country"
      />
    )

    await user.click(screen.getByRole("button", { name: "Country" }))
    await user.click(await screen.findByRole("button", { name: "Retry" }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})
