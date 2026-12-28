// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CountriesTab } from "./countries-tab"

const mockUseCountriesQuery = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-geography", () => ({
  useCountriesQuery: (params: unknown) => mockUseCountriesQuery(params),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

const country = {
  alpha2Code: "TH",
  alpha3Code: "THA",
  numericCode: "764",
  name: "Thailand",
  internationalName: "Kingdom of Thailand",
  phoneDialCode: "+66",
  defaultCurrencyCode: "THB",
  postalCodeRegex: "^\\d{5}$",
  addressFormatTemplate: null,
  isActive: true,
  isSystemSeeded: true,
  sortOrder: 0,
}

beforeEach(() => {
  mockUseCountriesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [country],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("CountriesTab", () => {
  it("renders countries and opens detail panel with falsy 0 sortOrder", async () => {
    const user = userEvent.setup()
    render(<CountriesTab />)

    expect(screen.getAllByText("TH").length).toBeGreaterThan(0)
    await user.click(screen.getAllByText("Thailand")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("764")).toBeInTheDocument()
    expect(screen.getByText("0")).toBeInTheDocument()
  })

  it("handles error and retry states", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUseCountriesQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      items: [],
      meta: { pageNumber: 1, totalPages: 0, totalCount: 0, hasPrevious: false, hasNext: false },
      refetch,
    })

    render(<CountriesTab />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
