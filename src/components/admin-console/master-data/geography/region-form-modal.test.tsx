// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { RegionDto } from "@/api/generated/types/RegionDto"
import { RegionFormModal } from "./region-form-modal"

const mockCreate = vi.fn()
const mockUpdate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-geography", () => ({
  useRegionMutations: () => ({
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
      onClick={() => onChange(title.includes("Country") ? "TH" : "TH-10")}
    >
      {value ?? title}
    </button>
  ),
  MasterDataEnumSelect: ({
    title,
    value,
    onChange,
  }: {
    title: string
    value: string | null
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("STATE")}>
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

const existingRegion: RegionDto = {
  code: "TH-10",
  countryAlpha2Code: "TH",
  name: "Bangkok",
  internationalName: "Bangkok",
  regionType: "PROVINCE",
  parentRegionCode: null,
  postalCodePrefix: "10",
  isActive: true,
  isSystemSeeded: true,
  sortOrder: 1,
}

describe("RegionFormModal", () => {
  it("rejects whitespace-only required fields and creates valid region", async () => {
    const user = userEvent.setup()
    render(<RegionFormModal open editing={null} onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Select Country" }))
    await user.type(screen.getByLabelText("Region Code *"), "   ")
    await user.type(screen.getByLabelText("Name *"), "   ")
    await user.type(screen.getByLabelText("International Name *"), "   ")
    await user.click(screen.getByRole("button", { name: "Create Region" }))
    expect(mockCreate).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Region Code *"))
    await user.type(screen.getByLabelText("Region Code *"), " TH-50 ")
    await user.clear(screen.getByLabelText("Name *"))
    await user.type(screen.getByLabelText("Name *"), " Chiang Mai ")
    await user.clear(screen.getByLabelText("International Name *"))
    await user.type(screen.getByLabelText("International Name *"), " Chiang Mai ")
    await user.click(screen.getByRole("button", { name: "Create Region" }))

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          countryCode: "TH",
          code: "TH-50",
          name: "Chiang Mai",
          internationalName: "Chiang Mai",
        }),
      }),
      expect.any(Object)
    )
  })

  it("disables country and code in edit mode and submits update", async () => {
    const user = userEvent.setup()
    render(<RegionFormModal open editing={existingRegion} onOpenChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "TH" })).toBeDisabled()
    expect(screen.getByLabelText("Region Code *")).toBeDisabled()

    await user.clear(screen.getByLabelText("Name *"))
    await user.type(screen.getByLabelText("Name *"), "Krung Thep")
    await user.click(screen.getByRole("button", { name: "Save Changes" }))

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { code: "TH-10" },
        body: expect.objectContaining({ name: "Krung Thep" }),
      }),
      expect.any(Object)
    )
  })
})
