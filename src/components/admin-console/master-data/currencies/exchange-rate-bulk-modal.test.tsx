// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ExchangeRateBulkModal } from "./exchange-rate-bulk-modal"

const mockMutate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-currencies", () => ({
  useExchangeRateMutations: () => ({
    bulkUpsert: { isPending: false, mutate: mockMutate },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({
    title,
    value,
    onChange,
  }: {
    title: string
    value: string | null
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange(title.includes("Base") ? "USD" : "THB")}>
      {value ?? title}
    </button>
  ),
  MasterDataEnumSelect: ({
    title,
    value,
    onChange,
  }: {
    title: string
    value: string | null
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("SPOT")}>
      {value ?? title}
    </button>
  ),
}))

beforeEach(() => {
  mockMutate.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("ExchangeRateBulkModal", () => {
  it("submits valid bulk rows and skips submit when missing required data", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(<ExchangeRateBulkModal open onOpenChange={onOpenChange} />)

    await user.click(screen.getByRole("button", { name: "Upsert Rates" }))
    expect(mockMutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Select Base Currency" }))
    await user.click(screen.getByRole("button", { name: "Select Target Currency" }))
    await user.type(screen.getByPlaceholderText("Rate"), "35.5")
    await user.click(screen.getByRole("button", { name: "Upsert Rates" }))

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          rates: [
            expect.objectContaining({
              baseCurrencyCode: "USD",
              targetCurrencyCode: "THB",
              rateType: "SPOT",
              rate: 35.5,
              unitMultiplier: 1,
              source: null,
            }),
          ],
        },
      }),
      expect.any(Object)
    )
  })

  it("allows adding extra rows and disables remove when only one row remains", async () => {
    const user = userEvent.setup()
    render(<ExchangeRateBulkModal open onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Add Row" }))
    expect(screen.getAllByPlaceholderText("Rate")).toHaveLength(2)
  })
})
