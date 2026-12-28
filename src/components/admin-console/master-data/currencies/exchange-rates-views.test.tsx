// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import {
  ExchangeRateDetailPanel,
  ExchangeRatesMobileList,
  ExchangeRatesTable,
} from "./exchange-rates-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

afterEach(() => {
  cleanup()
})

const jpyRate: ExchangeRateDto = {
  refId: "rate-jpy",
  baseCurrencyCode: "JPY",
  targetCurrencyCode: "THB",
  rateType: "BOT",
  rate: 23.4,
  unitMultiplier: 100,
  effectiveDate: "2026-02-01",
  expiryDate: "2026-02-28",
  source: null,
  isActive: false,
}

describe("exchange-rates-views", () => {
  it("renders table with unitMultiplier > 1 label and selects row", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<ExchangeRatesTable items={[jpyRate]} onSelect={onSelect} />)

    expect(screen.getByText("23.4 (per 100)")).toBeInTheDocument()
    expect(screen.getByText("Inactive")).toBeInTheDocument()
    await user.click(screen.getByText("23.4 (per 100)"))
    expect(onSelect).toHaveBeenCalledWith(jpyRate)
  })

  it("renders mobile list and selects item", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<ExchangeRatesMobileList items={[jpyRate]} onSelect={onSelect} />)

    await user.click(screen.getByRole("button", { name: /JPY/i }))
    expect(onSelect).toHaveBeenCalledWith(jpyRate)
  })

  it("renders detail panel and invokes onEdit and onToggleActive", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onToggleActive = vi.fn()
    render(
      <ExchangeRateDetailPanel
        selected={jpyRate}
        onClose={vi.fn()}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("100")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Activate" }))
    expect(onEdit).toHaveBeenCalledWith(jpyRate)
    expect(onToggleActive).toHaveBeenCalledWith(jpyRate)
  })
})
