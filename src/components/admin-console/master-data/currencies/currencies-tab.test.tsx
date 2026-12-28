// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CurrenciesTab } from "./currencies-tab"

const mockUseCurrenciesQuery = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-currencies", () => ({
  useCurrenciesQuery: (params: unknown) => mockUseCurrenciesQuery(params),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

const usd = {
  code: "USD",
  numericCode: "840",
  name: "US Dollar",
  internationalName: "United States Dollar",
  symbol: "$",
  symbolBeforeAmount: true,
  decimalPlaces: 2,
  roundingMode: "HalfUp",
  cashRoundingIncrement: 0,
  isActive: true,
  isSystemSeeded: true,
  sortOrder: 0,
}

beforeEach(() => {
  mockUseCurrenciesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [usd],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("CurrenciesTab", () => {
  it("renders currencies and opens detail panel with falsy 0 values on row click", async () => {
    const user = userEvent.setup()
    render(<CurrenciesTab />)

    expect(screen.getAllByText("USD").length).toBeGreaterThan(0)
    expect(screen.getByText("1 currencies")).toBeInTheDocument()

    await user.click(screen.getAllByText("USD")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("840")).toBeInTheDocument()
    expect(screen.getByText("Before amount")).toBeInTheDocument()
    expect(screen.getAllByText("0")).toHaveLength(2)
  })

  it("shows error state and retries on failure", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUseCurrenciesQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      items: [],
      meta: { pageNumber: 1, totalPages: 0, totalCount: 0, hasPrevious: false, hasNext: false },
      refetch,
    })

    render(<CurrenciesTab />)
    expect(screen.getByText("Failed to load currencies")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("shows empty state when no currencies match", () => {
    mockUseCurrenciesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      items: [],
      meta: { pageNumber: 1, totalPages: 0, totalCount: 0, hasPrevious: false, hasNext: false },
      refetch: vi.fn(),
    })

    render(<CurrenciesTab />)
    expect(screen.getByText("No currencies found")).toBeInTheDocument()
  })
})
