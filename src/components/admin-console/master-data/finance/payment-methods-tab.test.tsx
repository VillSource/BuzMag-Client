// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PaymentMethodsTab } from "./payment-methods-tab"

const mockUseQuery = vi.fn()
const mockSetDefault = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-finance", () => ({
  usePaymentMethodsQuery: (params: unknown) => mockUseQuery(params),
  usePaymentMethodMutations: () => ({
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
        code: "WIRE",
        name: "Wire",
        internationalName: "Wire",
        category: "BANK_TRANSFER",
        surchargePercent: 1.5,
        requiresBankAccount: true,
        requiresReferenceNumber: true,
        requiresChequeDate: false,
        isActive: true,
        isDefault: false,
        isSystemSeeded: false,
      },
    ],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("PaymentMethodsTab", () => {
  it("opens create modal and triggers Set Default from detail panel", async () => {
    const user = userEvent.setup()
    render(<PaymentMethodsTab />)

    await user.click(screen.getByRole("button", { name: "Add Method" }))
    expect(screen.getByRole("heading", { name: "Create Payment Method" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getAllByText("WIRE")[0])
    await user.click(screen.getByRole("button", { name: "Set Default" }))
    expect(mockSetDefault).toHaveBeenCalledWith({ path: { code: "WIRE" } }, expect.any(Object))
  })
})
