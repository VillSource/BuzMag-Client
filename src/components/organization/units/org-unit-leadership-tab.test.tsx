// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitLeadershipTab } from "@/components/organization/units/org-unit-leadership-tab"

const mockQuery = vi.fn()
vi.mock("@/hooks/use-org-units", () => ({
  useOrgUnitLeadershipChainQuery: (id: string) => mockQuery(id),
}))

describe("OrgUnitLeadershipTab", () => {
  afterEach(cleanup)

  it("renders error retry, empty message, and chain nodes", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockQuery.mockReturnValueOnce({ isLoading: false, isError: true, refetch })
    const { rerender } = render(<OrgUnitLeadershipTab refId="u-1" />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)

    mockQuery.mockReturnValueOnce({ isLoading: false, isError: false, data: { chain: [] } })
    rerender(<OrgUnitLeadershipTab refId="u-1" />)
    expect(
      screen.getByText("No leadership chain nodes returned for this unit.")
    ).toBeInTheDocument()

    mockQuery.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      data: {
        chain: [
          {
            ouRefId: "u-1",
            depthFromTarget: 0,
            ouCode: "ENG",
            ouName: "Engineering",
            managerTitle: "VP Eng",
            ouIsActive: true,
          },
          {
            ouRefId: "u-0",
            depthFromTarget: 1,
            ouCode: "CORP",
            ouName: "Corp",
            managerTitle: null,
            ouIsActive: true,
          },
        ],
      },
    })
    rerender(<OrgUnitLeadershipTab refId="u-1" />)
    expect(screen.getByText("VP Eng")).toBeInTheDocument()
    expect(screen.getByText("Vacant manager position")).toBeInTheDocument()
  })
})
