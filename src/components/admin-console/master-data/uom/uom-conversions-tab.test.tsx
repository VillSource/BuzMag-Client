// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { UomConversionsTab } from "./uom-conversions-tab"

const mockUseQuery = vi.fn()
const mockDeactivate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-uom", () => ({
  useUomConversionsQuery: (params: unknown) => mockUseQuery(params),
  useUomConversionMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: vi.fn() },
    deactivate: { isPending: false, mutate: mockDeactivate },
    remove: { isPending: false, mutate: vi.fn() },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({ placeholder }: { placeholder: string }) => (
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
        refId: "conv-1",
        fromUomCode: "KG",
        toUomCode: "G",
        factor: 1000,
        allowInverse: true,
        description: "Metric",
        isActive: true,
      },
    ],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("UomConversionsTab", () => {
  it("opens create modal and triggers deactivate from detail panel", async () => {
    const user = userEvent.setup()
    render(<UomConversionsTab />)

    await user.click(screen.getByRole("button", { name: "Add Conversion" }))
    expect(screen.getByRole("heading", { name: "Create UoM Conversion" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getByText("KG → G"))
    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(mockDeactivate).toHaveBeenCalledWith({ path: { refId: "conv-1" } }, expect.any(Object))
  })
})
