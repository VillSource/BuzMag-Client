// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TaxCodesTab } from "./tax-codes-tab"

const mockUseQuery = vi.fn()
const mockSetDefault = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-finance", () => ({
  useTaxCodesQuery: (params: unknown) => mockUseQuery(params),
  useTaxCodeMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: vi.fn() },
    deactivate: { isPending: false, mutate: vi.fn() },
    setDefault: { isPending: false, mutate: mockSetDefault },
    remove: { isPending: false, mutate: vi.fn() },
  }),
}))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataEnumSelect: ({ placeholder }: { placeholder: string }) => (
    <button type="button">{placeholder}</button>
  ),
}))

beforeEach(() => {
  mockSetDefault.mockReset()
  mockUseQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [
      {
        code: "VAT7",
        name: "VAT 7%",
        internationalName: "VAT 7%",
        taxType: "VAT",
        rate: 7,
        roundingMode: "HALF_UP",
        isInclusive: false,
        isRecoverable: true,
        salesGlAccountCode: null,
        purchaseGlAccountCode: null,
        isActive: true,
        isDefault: false,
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

describe("TaxCodesTab", () => {
  it("opens create modal and triggers Set Default from detail panel", async () => {
    const user = userEvent.setup()
    render(<TaxCodesTab />)

    await user.click(screen.getByRole("button", { name: "Add Tax Code" }))
    expect(screen.getByRole("heading", { name: "Create Tax Code" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getAllByText("VAT7")[0])
    await user.click(screen.getByRole("button", { name: "Set Default" }))
    expect(mockSetDefault).toHaveBeenCalledWith({ path: { code: "VAT7" } }, expect.any(Object))
  })
})
