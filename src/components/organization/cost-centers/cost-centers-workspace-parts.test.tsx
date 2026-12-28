// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  CostCentersBody,
  CostCentersToolbar,
} from "@/components/organization/cost-centers/cost-centers-workspace-parts"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

describe("cost-centers-workspace-parts", () => {
  afterEach(cleanup)

  it("renders toolbar Clear and mobile Add buttons and fires callbacks", async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    const onOpenCreate = vi.fn()

    render(
      <CostCentersToolbar
        isMobile
        legalEntityRefId="all"
        legalEntityOptions={[{ value: "le-1", label: "Acme" }]}
        keyword="eng"
        functionType="all"
        fnTypes={[]}
        postingFilter="all"
        statusFilter="all"
        hasFilters
        onLegalEntityChange={vi.fn()}
        onKeywordChange={vi.fn()}
        onFunctionTypeChange={vi.fn()}
        onPostingChange={vi.fn()}
        onStatusChange={vi.fn()}
        onClear={onClear}
        onOpenCreate={onOpenCreate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(onClear).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Add cost center" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })

  it("renders loading, error, and empty states in CostCentersBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreate = vi.fn()
    const base = {
      items: [],
      onRetry,
      onCreate,
      onInspect: vi.fn(),
      onOpenFullPage: vi.fn(),
      onEdit: vi.fn(),
      onToggleActive: vi.fn(),
      onTogglePosting: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<CostCentersBody {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument()

    rerender(<CostCentersBody {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<CostCentersBody {...base} isLoading={false} isError={false} />)
    expect(screen.getByText("No cost centers found")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add cost center" }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })
})
