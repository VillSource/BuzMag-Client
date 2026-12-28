// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PaymentMethodDto } from "@/api/generated/types/PaymentMethodDto"
import { PaymentMethodFormModal } from "./payment-method-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-finance", () => ({
  usePaymentMethodMutations: () => ({
    create: { isPending: false, mutate: mockCreate },
    update: { isPending: false, mutate: mockUpdate },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataEnumSelect: ({
    value,
    onChange,
  }: {
    value: string | null
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("CARD")}>
      {value ?? "Category"}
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

const existing: PaymentMethodDto = {
  code: "BANK",
  name: "Bank Transfer",
  internationalName: "Bank Transfer",
  category: "BANK_TRANSFER",
  surchargePercent: 0,
  requiresBankAccount: true,
  requiresReferenceNumber: true,
  requiresChequeDate: false,
  isActive: true,
  isDefault: false,
  isSystemSeeded: true,
}

describe("PaymentMethodFormModal", () => {
  it("blocks whitespace-only required fields and creates valid method", async () => {
    const user = userEvent.setup()
    render(<PaymentMethodFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.type(screen.getByLabelText("Code *"), "   ")
    await user.type(screen.getByLabelText("Name *"), "   ")
    await user.type(screen.getByLabelText("International Name *"), "   ")
    await user.click(screen.getByRole("button", { name: "Create Method" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Code *"))
    await user.type(screen.getByLabelText("Code *"), "CARD")
    await user.clear(screen.getByLabelText("Name *"))
    await user.type(screen.getByLabelText("Name *"), "Credit Card")
    await user.clear(screen.getByLabelText("International Name *"))
    await user.type(screen.getByLabelText("International Name *"), "Credit Card")
    await user.click(screen.getByRole("button", { name: "Create Method" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ code: "CARD", name: "Credit Card", surchargePercent: 0 }),
      }),
      expect.any(Object)
    )
  })

  it("disables code in edit mode and submits update", async () => {
    const user = userEvent.setup()
    render(<PaymentMethodFormModal open editing={existing} onOpenChange={vi.fn()} />)

    expect(screen.getByLabelText("Code *")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Save Changes" }))
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: { code: "BANK" } }),
      expect.any(Object)
    )
  })
})
