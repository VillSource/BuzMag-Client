// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CatalogDetailFrame } from "@/components/organization/jobs/catalog-detail-frame"

describe("CatalogDetailFrame", () => {
  afterEach(cleanup)

  it("renders loading and error retry states", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const base = {
      backLabel: "Back",
      onBack: vi.fn(),
      title: "Job Title",
      onRetry,
      onEdit: vi.fn(),
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
      rows: [],
    }

    const { rerender } = render(<CatalogDetailFrame {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()

    rerender(<CatalogDetailFrame {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders rows, badges, and triggers edit/toggle/delete actions when code is provided", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onToggleActive = vi.fn()
    const onDelete = vi.fn()

    render(
      <CatalogDetailFrame
        backLabel="Back to Jobs"
        onBack={vi.fn()}
        title="Software Engineer"
        subtitle="SWE"
        code="SWE-1"
        isActive
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onToggleActive={onToggleActive}
        onDelete={onDelete}
        rows={[{ label: "Grade", value: "G5" }]}
      />
    )

    expect(screen.getByText("G5")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(onEdit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(onToggleActive).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })
})
