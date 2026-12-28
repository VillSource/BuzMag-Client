// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { TaxCodeDto } from "@/api/generated/types/TaxCodeDto"
import { TaxCodeDetailPanel, TaxCodesMobileList, TaxCodesTable } from "./tax-codes-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const item: TaxCodeDto = {
  code: "VAT0",
  name: "Zero Rated",
  internationalName: "Zero Rated VAT",
  taxType: "VAT",
  rate: 0,
  roundingMode: "HALF_UP",
  isInclusive: true,
  isRecoverable: false,
  salesGlAccountCode: null,
  purchaseGlAccountCode: null,
  isActive: true,
  isDefault: false,
  isSystemSeeded: true,
}

describe("tax-codes-views", () => {
  it("renders table, mobile list, and detail panel including 0% rate", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<TaxCodesTable items={[item]} onSelect={onSelect} />)
    expect(screen.getByText("0%")).toBeInTheDocument()
    expect(screen.getByText("Inclusive")).toBeInTheDocument()
    await user.click(screen.getByText("VAT0"))
    expect(onSelect).toHaveBeenCalledWith(item)

    cleanup()
    render(<TaxCodesMobileList items={[item]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /VAT0/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)

    cleanup()
    render(
      <TaxCodeDetailPanel
        selected={item}
        isSettingDefault={false}
        onClose={vi.fn()}
        onSetDefault={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("Tax Inclusive")).toBeInTheDocument()
    expect(screen.getByText("No")).toBeInTheDocument()
  })
})
