// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PositionsVacancyTab } from "@/components/organization/positions/positions-vacancy-tab"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "le-1",
    setActiveLegalEntityRefId: vi.fn(),
  }),
  resolveRequiredLegalEntityRefId: () => "le-1",
}))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({
    options: [{ value: "le-1", label: "Acme" }],
    isLoading: false,
  }),
  useOrgUnitOptions: () => ({ options: [] }),
}))
vi.mock("@/hooks/use-org-positions", () => ({
  useOrgPositionVacancyQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    items: [
      {
        positionRefId: "p-1",
        positionCode: "POS-1",
        title: "SRE",
        headcount: 3,
        filledCount: 1,
        vacancyCount: 2,
        isVacant: true,
        isActive: true,
      },
    ],
  }),
}))

describe("PositionsVacancyTab", () => {
  afterEach(cleanup)

  it("aggregates totals and toggles Active only filter", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    render(<PositionsVacancyTab onInspectPosition={onInspect} />)

    expect(screen.getByText("Total HC: 3")).toBeInTheDocument()
    expect(screen.getByText("Filled: 1")).toBeInTheDocument()
    expect(screen.getByText("Open: 2")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Active only" }))
    expect(screen.getByRole("button", { name: "Include inactive" })).toBeInTheDocument()

    await user.click(screen.getByText("SRE"))
    expect(onInspect).toHaveBeenCalledWith("p-1")
  })
})
