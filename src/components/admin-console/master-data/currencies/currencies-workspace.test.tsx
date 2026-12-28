// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CurrenciesWorkspace } from "./currencies-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => ({ isPending: false, mutate: vi.fn() }),
}))
vi.mock("@/components/admin-console/master-data/currencies/currencies-tab", () => ({
  CurrenciesTab: () => <div data-testid="currencies-tab" />,
}))
vi.mock("@/components/admin-console/master-data/currencies/exchange-rates-tab", () => ({
  ExchangeRatesTab: () => <div data-testid="exchange-rates-tab" />,
}))

afterEach(() => {
  cleanup()
})

describe("CurrenciesWorkspace", () => {
  it("defaults to Currencies tab and switches to Exchange Rates tab", async () => {
    const user = userEvent.setup()
    render(<CurrenciesWorkspace />)

    expect(screen.getByRole("heading", { name: "Currencies & Rates" })).toBeInTheDocument()
    expect(screen.getByTestId("currencies-tab")).toBeInTheDocument()
    expect(screen.queryByTestId("exchange-rates-tab")).not.toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: "Exchange Rates" }))
    expect(screen.getByTestId("exchange-rates-tab")).toBeInTheDocument()
    expect(screen.queryByTestId("currencies-tab")).not.toBeInTheDocument()
  })
})
