// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PaymentMethodDto } from "@/api/generated/types/PaymentMethodDto"
import {
  PaymentMethodDetailPanel,
  PaymentMethodsMobileList,
  PaymentMethodsTable,
} from "./payment-methods-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const item: PaymentMethodDto = {
  code: "CHQ",
  name: "Cheque",
  internationalName: "Cheque",
  category: "CHEQUE",
  surchargePercent: 2.5,
  requiresBankAccount: true,
  requiresReferenceNumber: true,
  requiresChequeDate: true,
  isActive: true,
  isDefault: false,
  isSystemSeeded: false,
}

describe("payment-methods-views", () => {
  it("renders table, mobile list, and detail panel", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<PaymentMethodsTable items={[item]} onSelect={onSelect} />)
    expect(screen.getByText("2.5%")).toBeInTheDocument()
    await user.click(screen.getByText("CHQ"))
    expect(onSelect).toHaveBeenCalledWith(item)

    cleanup()
    render(<PaymentMethodsMobileList items={[item]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /CHQ/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)

    cleanup()
    render(
      <PaymentMethodDetailPanel
        selected={item}
        isSettingDefault={false}
        onClose={vi.fn()}
        onSetDefault={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getAllByText("Yes")).toHaveLength(3)
  })
})
