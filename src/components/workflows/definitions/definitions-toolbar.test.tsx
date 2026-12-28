// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DefinitionsToolbar } from "./definitions-toolbar"

afterEach(() => {
  cleanup()
})

describe("DefinitionsToolbar", () => {
  const baseFilters = {
    page: 2,
    pageSize: 20,
    searchTerm: "",
    statusFilter: "all" as const,
    labelId: "all",
  }

  it("resets page to 1 when searching and triggers New Workflow", async () => {
    const user = userEvent.setup()
    const onChangeFilters = vi.fn()
    const onOpenCreate = vi.fn()

    render(
      <DefinitionsToolbar
        filters={baseFilters}
        labels={[]}
        selectedCount={0}
        onChangeFilters={onChangeFilters}
        onOpenCreate={onOpenCreate}
        onImportFile={vi.fn()}
        onBulkPublish={vi.fn()}
        onBulkRetract={vi.fn()}
        onBulkDelete={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("Search workflows..."), "a")
    expect(onChangeFilters).toHaveBeenCalledWith({ searchTerm: "a", page: 1 })

    await user.click(screen.getByRole("button", { name: "New Workflow" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })

  it("shows bulk actions when items are selected and handles file import", async () => {
    const user = userEvent.setup()
    const onBulkPublish = vi.fn()
    const onBulkRetract = vi.fn()
    const onImportFile = vi.fn()

    const { container } = render(
      <DefinitionsToolbar
        filters={baseFilters}
        labels={[{ id: "l1", name: "HR", color: "#3b82f6", description: "" }]}
        selectedCount={3}
        onChangeFilters={vi.fn()}
        onOpenCreate={vi.fn()}
        onImportFile={onImportFile}
        onBulkPublish={onBulkPublish}
        onBulkRetract={onBulkRetract}
        onBulkDelete={vi.fn()}
      />
    )

    expect(screen.getByText("3 selected")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Publish" }))
    await user.click(screen.getByRole("button", { name: "Retract" }))
    expect(onBulkPublish).toHaveBeenCalledTimes(1)
    expect(onBulkRetract).toHaveBeenCalledTimes(1)

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(["{}"], "wf.json", { type: "application/json" })
    fireEvent.change(fileInput, { target: { files: [file] } })
    expect(onImportFile).toHaveBeenCalledWith(file)
  })
})
