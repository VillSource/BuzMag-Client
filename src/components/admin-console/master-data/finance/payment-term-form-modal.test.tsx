// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { PaymentTermDto } from "@/api/generated/types/PaymentTermDto"
import { PaymentTermFormModal } from "./payment-term-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-finance", () => ({
  usePaymentTermMutations: () => ({
    create: { isPending: false, mutate: mockCreate },
    update: { isPending: false, mutate: mockUpdate },
  }),
}))

beforeEach(() => {
  mockCreate.mockReset()
  mockUpdate.mockReset()
})

afterEach(() => {
  cleanup()
})

const existing: PaymentTermDto = {
  code: "NET30",
  name: "Net 30",
  internationalName: "Net 30 Days",
  netDays: 30,
  discountPercent: 2,
  discountDays: 10,
  endOfMonth: false,
  isCashOnDelivery: false,
  isActive: true,
  isDefault: true,
  isSystemSeeded: true,
  sortOrder: 0,
}

describe("PaymentTermFormModal", () => {
  it("blocks whitespace-only required fields and creates valid payment term", async () => {
    const user = userEvent.setup()
    render(<PaymentTermFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.type(screen.getByLabelText("Code *"), "   ")
    await user.type(screen.getByLabelText("Name *"), "   ")
    await user.type(screen.getByLabelText("International Name *"), "   ")
    await user.click(screen.getByRole("button", { name: "Create Term" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Code *"))
    await user.type(screen.getByLabelText("Code *"), "NET15")
    await user.clear(screen.getByLabelText("Name *"))
    await user.type(screen.getByLabelText("Name *"), "Net 15")
    await user.clear(screen.getByLabelText("International Name *"))
    await user.type(screen.getByLabelText("International Name *"), "Net 15")
    await user.click(screen.getByRole("button", { name: "Create Term" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ code: "NET15", name: "Net 15", netDays: 30 }),
      }),
      expect.any(Object)
    )
  })

  it("disables code in edit mode and submits update", async () => {
    const user = userEvent.setup()
    render(<PaymentTermFormModal open editing={existing} onOpenChange={vi.fn()} />)

    expect(screen.getByLabelText("Code *")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Save Changes" }))
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: { code: "NET30" } }),
      expect.any(Object)
    )
  })
})
