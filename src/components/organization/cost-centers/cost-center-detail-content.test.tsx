// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { CostCenterDetailResponse } from "@/api/generated/types/CostCenterDetailResponse"
import { CostCenterDetailContent } from "@/components/organization/cost-centers/cost-center-detail-content"

const sampleCostCenter: CostCenterDetailResponse = {
  refId: "cc-1",
  legalEntityRefId: "le-1",
  legalEntityCode: "ACME",
  legalEntityName: "Acme Corp",
  code: "CC-100",
  name: "Engineering Ops",
  intlName: "Eng Ops Intl",
  functionType: {
    key: "RND",
    displayName: "Research & Development",
    financialStatementLine: "Operating Expenses",
    isDirectOperatingCost: false,
    requiresPeriodEndAllocation: true,
  },
  isActive: true,
  isPostingBlocked: false,
  parent: { refId: "cc-0", code: "CC-000", name: "Corporate", intlName: "Corp", isActive: true },
  responsibleRefId: "pos-1",
  responsibleTitle: "VP Engineering",
  validFrom: "2026-01-01",
  validTo: "2027-12-31",
  description: "Main engineering cost center",
  createdOnUtc: "2026-01-01T00:00:00Z",
  children: [
    {
      refId: "cc-2",
      code: "CC-101",
      name: "Platform Team",
      intlName: "Platform",
      isActive: true,
    },
  ],
}

describe("CostCenterDetailContent", () => {
  afterEach(cleanup)

  it("renders loading skeleton and error retry state", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const base = {
      item: undefined,
      onRetry,
      onEdit: vi.fn(),
      onTogglePosting: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<CostCenterDetailContent {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()

    rerender(<CostCenterDetailContent {...base} isLoading={false} isError />)
    expect(screen.getByText("Could not load cost center")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders overview details and invokes action buttons", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onTogglePosting = vi.fn()
    const onToggleActive = vi.fn()
    const onDelete = vi.fn()

    render(
      <CostCenterDetailContent
        item={sampleCostCenter}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onTogglePosting={onTogglePosting}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
      />
    )

    expect(screen.getByText("CC-100")).toBeInTheDocument()
    expect(screen.getByText("Research & Development")).toBeInTheDocument()
    expect(screen.getByText("VP Engineering")).toBeInTheDocument()
    expect(screen.getByText("CC-000 — Corporate")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledWith(sampleCostCenter)

    await user.click(screen.getByRole("button", { name: "Block posting" }))
    expect(onTogglePosting).toHaveBeenCalledWith(sampleCostCenter)

    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(onToggleActive).toHaveBeenCalledWith(sampleCostCenter)

    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledWith(sampleCostCenter)
  })

  it("switches to Child Cost Centers tab and opens child", async () => {
    const user = userEvent.setup()
    const onNavigateChild = vi.fn()

    render(
      <CostCenterDetailContent
        item={sampleCostCenter}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onTogglePosting={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
        onNavigateChild={onNavigateChild}
      />
    )

    await user.click(screen.getByRole("tab", { name: /Child Cost Centers/i }))
    expect(screen.getByText("Platform Team")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open" }))
    expect(onNavigateChild).toHaveBeenCalledWith("cc-2")
  })

  it("shows empty children message and inactive/blocked labels", async () => {
    const user = userEvent.setup()
    render(
      <CostCenterDetailContent
        item={{
          ...sampleCostCenter,
          isActive: false,
          isPostingBlocked: true,
          parent: null,
          responsibleTitle: null,
          description: null,
          children: [],
        }}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onTogglePosting={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Unblock posting" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Activate" })).toBeInTheDocument()
    expect(screen.getByText("Blocked")).toBeInTheDocument()
    expect(screen.getByText("Unassigned")).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: /Child Cost Centers/i }))
    expect(screen.getByText("No child cost centers under this node.")).toBeInTheDocument()
  })
})
