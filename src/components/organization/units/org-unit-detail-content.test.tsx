// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { OrganizationUnitDetailResponse } from "@/api/generated/types/OrganizationUnitDetailResponse"
import { OrgUnitDetailContent } from "@/components/organization/units/org-unit-detail-content"

vi.mock("@/hooks/use-org-units", () => ({
  useOrgUnitLeadershipChainQuery: () => ({ isLoading: false, isError: false, data: { chain: [] } }),
}))

const sampleUnit: OrganizationUnitDetailResponse = {
  refId: "u-1",
  code: "ENG",
  name: "Engineering",
  intlName: "Eng Intl",
  type: { refId: "ut-1", code: "DIV", name: "Division" },
  isActive: true,
  depth: 1,
  hierarchyPath: "/corp/eng",
  parentName: "Corporate",
  parentCode: "CORP",
  managerTitle: "VP Eng",
  managerCode: "POS-01",
  createdOnUtc: "2026-01-01T00:00:00Z",
  children: [
    {
      refId: "u-2",
      code: "PLAT",
      name: "Platform",
      intlName: "Plat",
      typeName: "Team",
      isActive: true,
    },
  ],
}

describe("OrgUnitDetailContent", () => {
  afterEach(cleanup)

  it("renders loading and error retry state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const base = {
      unit: undefined,
      onRetry,
      onEdit: vi.fn(),
      onMove: vi.fn(),
      onAssignManager: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<OrgUnitDetailContent {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()

    rerender(<OrgUnitDetailContent {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders overview, triggers actions, and navigates to child unit", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onMove = vi.fn()
    const onAssignManager = vi.fn()
    const onToggleActive = vi.fn()
    const onDelete = vi.fn()
    const onNavigateUnit = vi.fn()

    render(
      <OrgUnitDetailContent
        unit={sampleUnit}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onMove={onMove}
        onAssignManager={onAssignManager}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
        onNavigateUnit={onNavigateUnit}
      />
    )

    expect(screen.getByText("/corp/eng")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledWith(sampleUnit)
    await user.click(screen.getByRole("button", { name: "Move" }))
    expect(onMove).toHaveBeenCalledWith(sampleUnit)
    await user.click(screen.getByRole("button", { name: "Manager" }))
    expect(onAssignManager).toHaveBeenCalledWith(sampleUnit)
    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(onToggleActive).toHaveBeenCalledWith(sampleUnit)
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledWith(sampleUnit)

    await user.click(screen.getByRole("tab", { name: /Children/i }))
    await user.click(screen.getByRole("button", { name: "Open" }))
    expect(onNavigateUnit).toHaveBeenCalledWith("u-2")
  })
})
