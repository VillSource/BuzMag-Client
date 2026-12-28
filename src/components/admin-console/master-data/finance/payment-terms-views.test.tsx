// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PaymentTermDto } from "@/api/generated/types/PaymentTermDto"
import {
  PaymentTermDetailPanel,
  PaymentTermsMobileList,
  PaymentTermsTable,
} from "./payment-terms-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const item: PaymentTermDto = {
  code: "COD",
  name: "Cash on Delivery",
  internationalName: "Cash on Delivery",
  netDays: 0,
  discountPercent: 2,
  discountDays: 5,
  endOfMonth: true,
  isCashOnDelivery: true,
  isActive: true,
  isDefault: false,
  isSystemSeeded: true,
  sortOrder: 0,
}

describe("payment-terms-views", () => {
  it("renders table, mobile list, and detail panel with falsy 0 netDays", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<PaymentTermsTable items={[item]} onSelect={onSelect} />)
    expect(screen.getByText("0d (EOM)")).toBeInTheDocument()
    expect(screen.getByText("2% / 5d")).toBeInTheDocument()
    await user.click(screen.getByRole("cell", { name: "COD" }))
    expect(onSelect).toHaveBeenCalledWith(item)

    cleanup()
    render(<PaymentTermsMobileList items={[item]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /COD/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)

    cleanup()
    render(
      <PaymentTermDetailPanel
        selected={item}
        isSettingDefault={false}
        onClose={vi.fn()}
        onSetDefault={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("2% within 5 days")).toBeInTheDocument()
    expect(screen.getAllByText("0")).toHaveLength(2)
  })
})
