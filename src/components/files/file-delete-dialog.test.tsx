// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FileDeleteDialog } from "./file-delete-dialog"

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "quarterly-report.pdf",
    contentType: "application/pdf",
    sizeBytes: 2048,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Document",
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("FileDeleteDialog", () => {
  it("stays closed when file is null", () => {
    render(
      <FileDeleteDialog
        file={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onConfirmDelete={vi.fn()}
      />
    )

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("displays file name and invokes onConfirmDelete when confirmed", async () => {
    const user = userEvent.setup()
    const file = makeFile({ originalFileName: "budget-2026.xlsx" })
    const onConfirmDelete = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <FileDeleteDialog
        file={file}
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirmDelete={onConfirmDelete}
      />
    )

    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(screen.getByText("Move file to Trash?")).toBeInTheDocument()
    expect(screen.getByText("budget-2026.xlsx")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Move to Trash" }))
    expect(onConfirmDelete).toHaveBeenCalledTimes(1)
    expect(onConfirmDelete).toHaveBeenCalledWith(file)
  })

  it("invokes onOpenChange(false) when Cancel is clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirmDelete = vi.fn()

    render(
      <FileDeleteDialog
        file={makeFile()}
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirmDelete={onConfirmDelete}
      />
    )

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onConfirmDelete).not.toHaveBeenCalled()
  })

  it("disables actions and blocks Escape dismissal while pending", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirmDelete = vi.fn()

    render(
      <FileDeleteDialog
        file={makeFile()}
        isPending
        onOpenChange={onOpenChange}
        onConfirmDelete={onConfirmDelete}
      />
    )

    const cancelButton = screen.getByRole("button", { name: "Cancel" })
    const confirmButton = screen.getByRole("button", { name: /Move to Trash/i })

    expect(cancelButton).toBeDisabled()
    expect(confirmButton).toBeDisabled()

    await user.keyboard("{Escape}")
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onConfirmDelete).not.toHaveBeenCalled()
  })

  it("renders long filenames without crashing", () => {
    const longName = `${"very-long-name-".repeat(12)}.pdf`
    render(
      <FileDeleteDialog
        file={makeFile({ originalFileName: longName })}
        isPending={false}
        onOpenChange={vi.fn()}
        onConfirmDelete={vi.fn()}
      />
    )

    expect(screen.getByText(longName)).toBeInTheDocument()
  })
})
