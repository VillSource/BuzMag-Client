// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { FinanceWorkspace } from "./finance-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => ({ isPending: false, mutate: vi.fn() }),
}))
vi.mock("@/components/admin-console/master-data/finance/tax-codes-tab", () => ({
  TaxCodesTab: () => <div data-testid="tax-codes-tab" />,
}))
vi.mock("@/components/admin-console/master-data/finance/payment-terms-tab", () => ({
  PaymentTermsTab: () => <div data-testid="payment-terms-tab" />,
}))
vi.mock("@/components/admin-console/master-data/finance/payment-methods-tab", () => ({
  PaymentMethodsTab: () => <div data-testid="payment-methods-tab" />,
}))

afterEach(() => {
  cleanup()
})

describe("FinanceWorkspace", () => {
  it("switches across Tax Codes, Payment Terms, and Payment Methods tabs", async () => {
    const user = userEvent.setup()
    render(<FinanceWorkspace />)

    expect(screen.getByTestId("tax-codes-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Payment Terms" }))
    expect(screen.getByTestId("payment-terms-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Payment Methods" }))
    expect(screen.getByTestId("payment-methods-tab")).toBeInTheDocument()
  })
})
