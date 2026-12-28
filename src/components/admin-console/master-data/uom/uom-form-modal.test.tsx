// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UnitOfMeasureDto } from "@/api/generated/types/UnitOfMeasureDto"
import { UomFormModal } from "./uom-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-uom", () => ({
  useUnitOfMeasureMutations: () => ({
    create: { isPending: false, mutate: mockCreate },
    update: { isPending: false, mutate: mockUpdate },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataEnumSelect: ({
    value,
    title,
    onChange,
  }: {
    value: string | null
    title: string
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("WEIGHT")}>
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

const existingUom: UnitOfMeasureDto = {
  code: "KG",
  name: "Kilogram",
  internationalName: "Kilogram",
  symbol: "kg",
  dimension: "WEIGHT",
  decimalPlaces: 3,
  roundingMode: "HALF_UP",
  isBaseUnit: true,
  isActive: true,
  isSystemSeeded: true,
}

describe("UomFormModal", () => {
  it("rejects whitespace-only required fields and creates valid UoM", async () => {
    const user = userEvent.setup()
    render(<UomFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.type(screen.getByLabelText("Code *"), "   ")
    await user.type(screen.getByLabelText("Symbol *"), "   ")
    await user.type(screen.getByLabelText("Name *"), "   ")
    await user.type(screen.getByLabelText("International Name *"), "   ")
    await user.click(screen.getByRole("button", { name: "Create UoM" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Code *"))
    await user.type(screen.getByLabelText("Code *"), "LB")
    await user.clear(screen.getByLabelText("Symbol *"))
    await user.type(screen.getByLabelText("Symbol *"), "lb")
    await user.clear(screen.getByLabelText("Name *"))
    await user.type(screen.getByLabelText("Name *"), "Pound")
    await user.clear(screen.getByLabelText("International Name *"))
    await user.type(screen.getByLabelText("International Name *"), "Pound")
    await user.click(screen.getByRole("button", { name: "Create UoM" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ code: "LB", symbol: "lb", name: "Pound", isActive: true }),
      }),
      expect.any(Object)
    )
  })

  it("disables code in edit mode and submits update", async () => {
    const user = userEvent.setup()
    render(<UomFormModal open editing={existingUom} onOpenChange={vi.fn()} />)

    expect(screen.getByLabelText("Code *")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Save Changes" }))

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: { code: "KG" } }),
      expect.any(Object)
    )
  })
})
