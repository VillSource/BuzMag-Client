// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { UomTab } from "./uom-tab"

const mockUseQuery = vi.fn()
const mockDeactivate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-uom", () => ({
  useUnitsOfMeasureQuery: (params: unknown) => mockUseQuery(params),
  useUnitOfMeasureMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: vi.fn() },
    deactivate: { isPending: false, mutate: mockDeactivate },
    remove: { isPending: false, mutate: vi.fn() },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataEnumSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
}))

beforeEach(() => {
  mockDeactivate.mockReset()
  mockUseQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [
      {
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
      },
    ],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("UomTab", () => {
  it("opens create modal and triggers deactivate from detail panel", async () => {
    const user = userEvent.setup()
    render(<UomTab />)

    await user.click(screen.getByRole("button", { name: "Add UoM" }))
    expect(screen.getByRole("heading", { name: "Create Unit of Measure" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getAllByText("KG")[0])
    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(mockDeactivate).toHaveBeenCalledWith({ path: { code: "KG" } }, expect.any(Object))
  })
})
