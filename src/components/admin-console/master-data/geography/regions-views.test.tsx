// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import { RegionDetailPanel, RegionsMobileList, RegionsTable } from "./regions-views"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

afterEach(() => {
  cleanup()
})

const region: RegionDto = {
  code: "TH-50",
  countryAlpha2Code: "TH",
  name: "Chiang Mai",
  internationalName: "Chiang Mai",
  regionType: "PROVINCE",
  parentRegionCode: "TH-N",
  postalCodePrefix: "50",
  isActive: false,
  isSystemSeeded: false,
  sortOrder: 0,
}

describe("regions-views", () => {
  it("renders table and mobile list and selects item", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<RegionsTable items={[region]} onSelect={onSelect} />)
    await user.click(screen.getByText("TH-50"))
    expect(onSelect).toHaveBeenCalledWith(region)

    cleanup()
    render(<RegionsMobileList items={[region]} onSelect={onSelect} />)
    await user.click(screen.getByRole("button", { name: /TH-50/i }))
    expect(onSelect).toHaveBeenCalledTimes(2)
  })

  it("renders detail panel actions and falsy 0 sortOrder", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(
      <RegionDetailPanel
        selected={region}
        isToggling={false}
        onClose={vi.fn()}
        onEdit={onEdit}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("0")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledWith(region)
  })
})
