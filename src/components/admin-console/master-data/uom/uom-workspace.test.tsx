// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UomWorkspace } from "./uom-workspace"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => ({ isPending: false, mutate: vi.fn() }),
}))
vi.mock("@/components/admin-console/master-data/uom/uom-tab", () => ({
  UomTab: () => <div data-testid="uom-tab" />,
}))
vi.mock("@/components/admin-console/master-data/uom/uom-conversions-tab", () => ({
  UomConversionsTab: () => <div data-testid="uom-conversions-tab" />,
}))

afterEach(() => {
  cleanup()
})

describe("UomWorkspace", () => {
  it("switches between Units of Measure and Conversions tabs", async () => {
    const user = userEvent.setup()
    render(<UomWorkspace />)

    expect(screen.getByTestId("uom-tab")).toBeInTheDocument()
    await user.click(screen.getByRole("tab", { name: "Conversions" }))
    expect(screen.getByTestId("uom-conversions-tab")).toBeInTheDocument()
  })
})
