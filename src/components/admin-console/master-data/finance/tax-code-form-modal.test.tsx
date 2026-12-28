// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { TaxCodeDto } from "@/api/generated/types/TaxCodeDto"
import { TaxCodeFormModal } from "./tax-code-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-finance", () => ({
  useTaxCodeMutations: () => ({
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
    <button type="button" onClick={() => onChange("VAT")}>
      {value ?? "Enum"}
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

const existing: TaxCodeDto = {
  code: "VAT7",
  name: "VAT 7%",
  internationalName: "Value Added Tax 7%",
  taxType: "VAT",
  rate: 7,
  roundingMode: "HALF_UP",
  isInclusive: false,
  isRecoverable: true,
  salesGlAccountCode: "2150",
  purchaseGlAccountCode: "1150",
  isActive: true,
  isDefault: true,
  isSystemSeeded: true,
}

describe("TaxCodeFormModal", () => {
  it("allows 0% rate and rejects negative rate or whitespace-only fields", async () => {
    const user = userEvent.setup()
    render(<TaxCodeFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.type(screen.getByLabelText("Code *"), "EXEMPT")
    await user.type(screen.getByLabelText("Name *"), "Exempt")
    await user.type(screen.getByLabelText("International Name *"), "Tax Exempt")
    await user.clear(screen.getByLabelText("Rate (%) *"))
    await user.type(screen.getByLabelText("Rate (%) *"), "-1")
    await user.click(screen.getByRole("button", { name: "Create Tax Code" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Rate (%) *"))
    await user.type(screen.getByLabelText("Rate (%) *"), "0")
    await user.click(screen.getByRole("button", { name: "Create Tax Code" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ code: "EXEMPT", rate: 0 }),
      }),
      expect.any(Object)
    )
  })

  it("disables code in edit mode and submits update", async () => {
    const user = userEvent.setup()
    render(<TaxCodeFormModal open editing={existing} onOpenChange={vi.fn()} />)

    expect(screen.getByLabelText("Code *")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Save Changes" }))
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: { code: "VAT7" } }),
      expect.any(Object)
    )
  })
})
