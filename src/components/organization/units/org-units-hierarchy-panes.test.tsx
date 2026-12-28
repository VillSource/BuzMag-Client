// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  OrgUnitsTablePane,
  OrgUnitsTreePane,
} from "@/components/organization/units/org-units-hierarchy-panes"

describe("org-units-hierarchy-panes", () => {
  afterEach(cleanup)

  it("handles empty legal entity, loading, error, and empty nodes states in OrgUnitsTreePane", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreateRoot = vi.fn()
    const base = {
      nodes: [],
      expandedIds: new Set<string>(),
      onRetry,
      onToggleExpand: vi.fn(),
      onInspect: vi.fn(),
      onOpenFullPage: vi.fn(),
      onAddChild: vi.fn(),
      onEdit: vi.fn(),
      onMove: vi.fn(),
      onAssignManager: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
      onCreateRoot,
    }

    const { rerender } = render(
      <OrgUnitsTreePane {...base} leRefId="" isLoading={false} isError={false} />
    )
    expect(screen.getByText("Create a legal entity first")).toBeInTheDocument()

    rerender(<OrgUnitsTreePane {...base} leRefId="le-1" isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument()

    rerender(<OrgUnitsTreePane {...base} leRefId="le-1" isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<OrgUnitsTreePane {...base} leRefId="le-1" isLoading={false} isError={false} />)
    await user.click(screen.getByRole("button", { name: "Add root unit" }))
    expect(onCreateRoot).toHaveBeenCalledTimes(1)
  })

  it("handles error and empty states in OrgUnitsTablePane", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const base = {
      items: [],
      onRetry,
      onInspect: vi.fn(),
      onOpenFullPage: vi.fn(),
      onAddChild: vi.fn(),
      onEdit: vi.fn(),
      onMove: vi.fn(),
      onAssignManager: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<OrgUnitsTablePane {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<OrgUnitsTablePane {...base} isLoading={false} isError={false} />)
    expect(screen.getByText("No organization units found")).toBeInTheDocument()
  })
})
