// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { UnitOfMeasureDto } from "@/api/generated/types/UnitOfMeasureDto"
import { UomDetailPanel, UomMobileList, UomTable } from "./uom-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const item: UnitOfMeasureDto = {
  code: "PCS",
  name: "Piece",
  internationalName: "Piece",
  symbol: "pc",
  dimension: "COUNT",
  decimalPlaces: 0,
  roundingMode: "HALF_UP",
  isBaseUnit: true,
  isActive: true,
  isSystemSeeded: true,
}

describe("uom-views", () => {
  it("renders table, mobile list, and detail panel including falsy 0 decimals", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<UomTable items={[item]} onSelect={onSelect} />)
    expect(screen.getAllByText("Base")).toHaveLength(2)
    await user.click(screen.getByText("PCS"))
    expect(onSelect).toHaveBeenCalledWith(item)

    cleanup()
    render(<UomMobileList items={[item]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /PCS/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)

    cleanup()
    const onEdit = vi.fn()
    render(
      <UomDetailPanel
        selected={item}
        onClose={vi.fn()}
        onEdit={onEdit}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("0")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledWith(item)
  })
})
