// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UomConversionDto } from "@/api/generated/types/UomConversionDto"
import {
  UomConversionDetailPanel,
  UomConversionsMobileList,
  UomConversionsTable,
} from "./uom-conversions-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const item: UomConversionDto = {
  refId: "c1",
  fromUomCode: "BOX",
  toUomCode: "PCS",
  factor: 12,
  allowInverse: false,
  description: null,
  isActive: false,
}

describe("uom-conversions-views", () => {
  it("renders table, mobile list, and detail panel actions", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<UomConversionsTable items={[item]} onSelect={onSelect} />)
    expect(screen.getByText("One-way")).toBeInTheDocument()
    await user.click(screen.getByText("BOX → PCS"))
    expect(onSelect).toHaveBeenCalledWith(item)

    cleanup()
    render(<UomConversionsMobileList items={[item]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /1 BOX = 12 PCS/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)

    cleanup()
    const onEdit = vi.fn()
    render(
      <UomConversionDetailPanel
        selected={item}
        onClose={vi.fn()}
        onEdit={onEdit}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("No")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledWith(item)
  })
})
