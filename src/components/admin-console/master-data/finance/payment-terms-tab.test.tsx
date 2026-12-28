// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PaymentTermsTab } from "./payment-terms-tab"

const mockUseQuery = vi.fn()
const mockSetDefault = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: (v: string) => v }))
vi.mock("@/hooks/use-master-data-finance", () => ({
  usePaymentTermsQuery: (params: unknown) => mockUseQuery(params),
  usePaymentTermMutations: () => ({
    create: { isPending: false, mutate: vi.fn() },
    update: { isPending: false, mutate: vi.fn() },
    activate: { isPending: false, mutate: vi.fn() },
    deactivate: { isPending: false, mutate: vi.fn() },
    setDefault: { isPending: false, mutate: mockSetDefault },
    remove: { isPending: false, mutate: vi.fn() },
  }),
}))

beforeEach(() => {
  mockSetDefault.mockReset()
  mockUseQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    items: [
      {
        code: "NET45",
        name: "Net 45",
        internationalName: "Net 45",
        netDays: 45,
        discountPercent: 0,
        discountDays: 0,
        endOfMonth: false,
        isCashOnDelivery: false,
        isActive: true,
        isDefault: false,
        isSystemSeeded: false,
        sortOrder: 0,
      },
    ],
    meta: { pageNumber: 1, totalPages: 1, totalCount: 1, hasPrevious: false, hasNext: false },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("PaymentTermsTab", () => {
  it("opens create modal and triggers Set Default from detail panel", async () => {
    const user = userEvent.setup()
    render(<PaymentTermsTab />)

    await user.click(screen.getByRole("button", { name: "Add Payment Term" }))
    expect(screen.getByRole("heading", { name: "Create Payment Term" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    await user.click(screen.getAllByText("NET45")[0])
    await user.click(screen.getByRole("button", { name: "Set Default" }))
    expect(mockSetDefault).toHaveBeenCalledWith({ path: { code: "NET45" } }, expect.any(Object))
  })
})
