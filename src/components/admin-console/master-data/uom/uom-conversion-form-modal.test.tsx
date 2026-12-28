// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UomConversionDto } from "@/api/generated/types/UomConversionDto"
import { UomConversionFormModal } from "./uom-conversion-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-uom", () => ({
  useUomConversionMutations: () => ({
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
      onClick={() => onChange(title.includes("From") ? "KG" : "G")}
    >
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

const existing: UomConversionDto = {
  refId: "conv-1",
  fromUomCode: "KG",
  toUomCode: "G",
  factor: 1000,
  allowInverse: true,
  description: "Metric weight",
  isActive: true,
}

describe("UomConversionFormModal", () => {
  it("blocks invalid non-positive factor and creates valid conversion", async () => {
    const user = userEvent.setup()
    render(<UomConversionFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Select From UoM" }))
    await user.click(screen.getByRole("button", { name: "Select To UoM" }))
    await user.type(screen.getByLabelText("Conversion Factor *"), "0")
    await user.click(screen.getByRole("button", { name: "Create Conversion" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Conversion Factor *"))
    await user.type(screen.getByLabelText("Conversion Factor *"), "1000")
    await user.click(screen.getByRole("button", { name: "Create Conversion" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          fromUomCode: "KG",
          toUomCode: "G",
          factor: 1000,
          allowInverse: true,
          isActive: true,
        }),
      }),
      expect.any(Object)
    )
  })

  it("disables unit selectors in edit mode and updates factor", async () => {
    const user = userEvent.setup()
    render(<UomConversionFormModal open editing={existing} onOpenChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "KG" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "G" })).toBeDisabled()
    await user.clear(screen.getByLabelText("Conversion Factor *"))
    await user.type(screen.getByLabelText("Conversion Factor *"), "1000.5")
    await user.click(screen.getByRole("button", { name: "Save Changes" }))

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { refId: "conv-1" },
        body: expect.objectContaining({ factor: 1000.5 }),
      }),
      expect.any(Object)
    )
  })
})
