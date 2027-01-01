// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DefinitionsTable } from "./definitions-table"

afterEach(() => {
  cleanup()
})

describe("DefinitionsTable", () => {
  const items = [
    {
      id: "row-1",
      definitionId: "def-1",
      name: "Invoice Flow",
      description: "Auto-approve invoices",
      version: 4,
      isPublished: true,
    },
    {
      id: "row-2",
      definitionId: "def-2",
      name: "System Hook",
      isReadonly: true,
      version: 1,
      isPublished: true,
    },
  ]

  it("handles row preview, studio button, select-all, and ignores interactive target clicks", async () => {
    const user = userEvent.setup()
    const onPreviewRow = vi.fn()
    const onOpenStudio = vi.fn()
    const onToggleSelectAll = vi.fn()

    render(
      <DefinitionsTable
        items={items}
        selectedIds={new Set()}
        onToggleSelect={vi.fn()}
        onToggleSelectAll={onToggleSelectAll}
        onPreviewRow={onPreviewRow}
        onOpenStudio={onOpenStudio}
        onClone={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={vi.fn()}
        onRetract={vi.fn()}
        onExport={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    await user.click(screen.getByText("Invoice Flow"))
    expect(onPreviewRow).toHaveBeenCalledWith(items[0])

    onPreviewRow.mockClear()
    const studioButtons = screen.getAllByRole("button", { name: "Studio" })
    await user.click(studioButtons[0])
    expect(onOpenStudio).toHaveBeenCalledWith("def-1")
    expect(onPreviewRow).not.toHaveBeenCalled()

    await user.click(screen.getByRole("checkbox", { name: "Select all workflows" }))
    expect(onToggleSelectAll).toHaveBeenCalledTimes(1)
  })

  it("opens row action menu and triggers Export JSON and Delete for editable row", async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    const onDelete = vi.fn()
    const onRetract = vi.fn()

    render(
      <DefinitionsTable
        items={[items[0]]}
        selectedIds={new Set(["def-1"])}
        onToggleSelect={vi.fn()}
        onToggleSelectAll={vi.fn()}
        onPreviewRow={vi.fn()}
        onOpenStudio={vi.fn()}
        onClone={vi.fn()}
        onRunTest={vi.fn()}
        onPublish={vi.fn()}
        onRetract={onRetract}
        onExport={onExport}
        onDelete={onDelete}
      />
    )

    await user.click(screen.getByRole("button", { name: "Workflow actions" }))
    await user.click(await screen.findByRole("menuitem", { name: "Export JSON" }))
    expect(onExport).toHaveBeenCalledWith(items[0])

    await user.click(screen.getByRole("button", { name: "Workflow actions" }))
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledWith(items[0])
  })
})
