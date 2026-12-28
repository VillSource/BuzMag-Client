// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import { ExchangeRateFormModal } from "./exchange-rate-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-currencies", () => ({
  useExchangeRateMutations: () => ({
    create: { isPending: false, mutate: mockCreate },
    update: { isPending: false, mutate: mockUpdate },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({
    title,
    value,
    disabled,
    onChange,
  }: {
    title: string
    value: string | null
    disabled?: boolean
    onChange: (v: string | null) => void
  }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(title.includes("Base") ? "USD" : "EUR")}
    >
      {value ?? title}
    </button>
  ),
  MasterDataEnumSelect: ({
    title,
    value,
    disabled,
    onChange,
  }: {
    title: string
    value: string | null
    disabled?: boolean
    onChange: (v: string | null) => void
  }) => (
    <button type="button" disabled={disabled} onClick={() => onChange("SPOT")}>
      {value ?? title}
    </button>
  ),
}))

beforeEach(() => {
  mockCreate.mockReset()
  mockUpdate.mockReset()
})

afterEach(() => {
  cleanup()
})

const existingRate: ExchangeRateDto = {
  refId: "rate-1",
  baseCurrencyCode: "USD",
  targetCurrencyCode: "THB",
  rateType: "SPOT",
  rate: 34.5,
  unitMultiplier: 1,
  effectiveDate: "2026-01-01",
  expiryDate: null,
  source: "BOT",
  isActive: true,
}

describe("ExchangeRateFormModal", () => {
  it("blocks submit when rate is missing or non-positive and creates when valid", async () => {
    const user = userEvent.setup()
    render(<ExchangeRateFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Select Base Currency" }))
    await user.click(screen.getByRole("button", { name: "Select Target Currency" }))
    await user.type(screen.getByLabelText("Rate *"), "0")
    await user.click(screen.getByRole("button", { name: "Create Rate" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Rate *"))
    await user.type(screen.getByLabelText("Rate *"), "0.92")
    await user.type(screen.getByLabelText("Source"), "  ECB  ")
    await user.click(screen.getByRole("button", { name: "Create Rate" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          baseCurrencyCode: "USD",
          targetCurrencyCode: "EUR",
          rate: 0.92,
          source: "ECB",
          isActive: true,
        }),
      }),
      expect.any(Object)
    )
  })

  it("locks immutable key fields in edit mode and submits update payload", async () => {
    const user = userEvent.setup()
    render(<ExchangeRateFormModal open editing={existingRate} onOpenChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "USD" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "THB" })).toBeDisabled()
    expect(screen.getByLabelText("Effective Date *")).toBeDisabled()

    await user.clear(screen.getByLabelText("Rate *"))
    await user.type(screen.getByLabelText("Rate *"), "35.25")
    await user.click(screen.getByRole("button", { name: "Save Changes" }))

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { refId: "rate-1" },
        body: expect.objectContaining({ rate: 35.25, source: "BOT" }),
      }),
      expect.any(Object)
    )
  })
})
