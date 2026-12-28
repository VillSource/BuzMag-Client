// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TimeZonesWorkspace } from "./time-zones-workspace"

const mockUseTimeZonesQuery = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (value: string) => value,
}))

vi.mock("@/hooks/use-master-data-time-zones", () => ({
  useTimeZonesQuery: (params: unknown) => mockUseTimeZonesQuery(params),
}))

vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => ({ isPending: false, mutate: vi.fn() }),
}))

vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({
    placeholder,
    onChange,
  }: {
    placeholder: string
    onChange: (value: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("US")}>
      {placeholder}
    </button>
  ),
}))

vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

beforeEach(() => {
  mockUseTimeZonesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [
      {
        code: "UTC",
        windowsId: "UTC",
        name: "Coordinated Universal Time",
        internationalName: "UTC",
        countryCode: null,
        baseUtcOffsetMinutes: 0,
        utcOffsetLabel: "UTC+00:00",
        supportsDaylightSaving: false,
        standardAbbreviation: "UTC",
        daylightAbbreviation: "UTC",
        isActive: true,
        isSystemSeeded: true,
        sortOrder: 0,
      },
    ],
    meta: {
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("TimeZonesWorkspace", () => {
  it("renders header, filters, and rows and opens detail panel on row click", async () => {
    const user = userEvent.setup()
    render(<TimeZonesWorkspace />)

    expect(screen.getByRole("heading", { name: "Time Zones" })).toBeInTheDocument()
    expect(screen.getByText("1 time zones")).toBeInTheDocument()

    await user.click(screen.getAllByText("UTC")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("displays readable DST filter label rather than raw value 'all'", () => {
    render(<TimeZonesWorkspace />)

    const dstTrigger = screen.getByRole("combobox", { name: "DST filter" })
    expect(dstTrigger).toHaveTextContent("All DST")
  })

  it("resets query page and passes country/keyword filters", async () => {
    const user = userEvent.setup()
    render(<TimeZonesWorkspace />)

    await user.click(screen.getByRole("button", { name: "All countries" }))
    expect(mockUseTimeZonesQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ countryCode: "US", pageNumber: 1 })
    )
  })
})
