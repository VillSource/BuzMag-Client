// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FilesListView } from "./files-list-view"

vi.mock("@/components/files/file-item-actions-menu", () => ({
  FileItemActionsMenu: () => <button type="button">Menu</button>,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "u1",
    originalFileName: "contract.pdf",
    contentType: "application/pdf",
    sizeBytes: 3072,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "u1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Document",
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("FilesListView", () => {
  it("renders table headers and handles click, double-click, and keyboard selection", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onSelectFile = vi.fn()
    const onPreview = vi.fn()

    render(
      <FilesListView
        files={[file]}
        selectedFileId="file-1"
        showOwnerTypeColumn
        isTrashView={false}
        canMutateFile={() => true}
        onSelectFile={onSelectFile}
        onPreview={onPreview}
        onDownload={vi.fn()}
        onInspect={vi.fn()}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    expect(screen.getByRole("columnheader", { name: "Resource" })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Uploaded" })).toBeInTheDocument()

    const row = screen.getByTitle("contract.pdf").closest("tr") as HTMLElement
    expect(row).toHaveAttribute("aria-selected", "true")

    await user.dblClick(row)
    expect(onPreview).toHaveBeenCalledWith(file)

    onSelectFile.mockClear()
    row.focus()
    await user.keyboard(" ")
    expect(onSelectFile).toHaveBeenCalledWith(file)
  })

  it("shows Deleted header, hides Resource column when disabled, and inspects on Enter in trash view", async () => {
    const user = userEvent.setup()
    const file = makeFile({ category: null })
    const onInspect = vi.fn()
    const onPreview = vi.fn()

    render(
      <FilesListView
        files={[file]}
        showOwnerTypeColumn={false}
        isTrashView
        canMutateFile={() => false}
        onSelectFile={vi.fn()}
        onPreview={onPreview}
        onDownload={vi.fn()}
        onInspect={onInspect}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    expect(screen.queryByRole("columnheader", { name: "Resource" })).not.toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Deleted" })).toBeInTheDocument()
    expect(screen.getByText("Other")).toBeInTheDocument()

    const row = screen.getByTitle("contract.pdf").closest("tr") as HTMLElement
    row.focus()
    await user.keyboard("{Enter}")
    expect(onInspect).toHaveBeenCalledWith(file)
    expect(onPreview).not.toHaveBeenCalled()
  })
})
