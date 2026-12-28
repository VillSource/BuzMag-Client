// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { GeographyWorkspace } from "./geography-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => ({ isPending: false, mutate: vi.fn() }),
}))
vi.mock("@/components/admin-console/master-data/geography/countries-tab", () => ({
  CountriesTab: () => <div data-testid="countries-tab" />,
}))
vi.mock("@/components/admin-console/master-data/geography/regions-tab", () => ({
  RegionsTab: () => <div data-testid="regions-tab" />,
}))
vi.mock("@/components/admin-console/master-data/geography/languages-tab", () => ({
  LanguagesTab: () => <div data-testid="languages-tab" />,
}))

afterEach(() => {
  cleanup()
})

describe("GeographyWorkspace", () => {
  it("switches cleanly between Countries, Regions, and Languages tabs", async () => {
    const user = userEvent.setup()
    render(<GeographyWorkspace />)

    expect(screen.getByTestId("countries-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Regions" }))
    expect(screen.getByTestId("regions-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Languages" }))
    expect(screen.getByTestId("languages-tab")).toBeInTheDocument()
  })
})
