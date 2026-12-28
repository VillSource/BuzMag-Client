// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ExchangeRatesTab } from "./exchange-rates-tab"

const mockUseExchangeRatesQuery = vi.fn()
const mockActivate = vi.fn()
const mockDeactivate = vi.fn()
const mockRemove = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-currencies", () => ({
  useExchangeRatesQuery: (params: unknown) => mockUseExchangeRatesQuery(params),
  useExchangeRateMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    bulkUpsert: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: mockActivate },
    deactivate: { isPending: false, mutate: mockDeactivate },
    remove: { isPending: false, mutate: mockRemove },
  }),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
  MasterDataEnumSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
}))

const rateItem = {
  refId: "rate-1",
  baseCurrencyCode: "USD",
  targetCurrencyCode: "THB",
  rateType: "SPOT",
  rate: 35.1,
  unitMultiplier: 1,
  effectiveDate: "2026-01-15",
  expiryDate: null,
  source: "BOT",
  isActive: true,
}

beforeEach(() => {
  mockActivate.mockReset()
  mockDeactivate.mockReset()
  mockRemove.mockReset()
  mockUseExchangeRatesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [rateItem],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("ExchangeRatesTab", () => {
  it("renders exchange rates and opens create/bulk modals", async () => {
    const user = userEvent.setup()
    render(<ExchangeRatesTab />)

    expect(screen.getByText("1 exchange rates")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Add Rate" }))
    expect(screen.getByText("Create Exchange Rate")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getByRole("button", { name: "Bulk Upsert" }))
    expect(screen.getByText("Bulk Upsert Exchange Rates")).toBeInTheDocument()
  })

  it("opens detail panel and triggers deactivate mutation", async () => {
    const user = userEvent.setup()
    render(<ExchangeRatesTab />)

    await user.click(screen.getAllByText("35.1")[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(mockDeactivate).toHaveBeenCalledWith({ path: { refId: "rate-1" } }, expect.any(Object))
  })
})
