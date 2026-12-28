// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FilesGridView } from "./files-grid-view"

vi.mock("@/components/files/file-thumbnail", () => ({
  FileThumbnail: ({ file }: { file: NormalizedFileAsset }) => (
    <div data-testid="thumb">{file.originalFileName}</div>
  ),
}))

vi.mock("@/components/files/file-item-actions-menu", () => ({
  FileItemActionsMenu: () => <button type="button">Menu</button>,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "u1",
    originalFileName: "banner.png",
    contentType: "image/png",
    sizeBytes: 2048,
    visibility: "Public",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: "https://cdn.example.com/banner.png",
    createdByUserId: "u1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Image",
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("FilesGridView", () => {
  it("selects on click and previews on double-click on desktop", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onSelectFile = vi.fn()
    const onPreview = vi.fn()
    const onInspect = vi.fn()

    render(
      <FilesGridView
        files={[file]}
        isMobile={false}
        selectedFileId="file-1"
        showOwnerTypeColumn
        isTrashView={false}
        canMutateFile={() => true}
        onSelectFile={onSelectFile}
        onPreview={onPreview}
        onDownload={vi.fn()}
        onInspect={onInspect}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    const card = screen.getByTitle("banner.png").closest("[tabindex='0']") as HTMLElement
    expect(card).toHaveAttribute("aria-selected", "true")

    await user.click(card)
    expect(onSelectFile).toHaveBeenCalledWith(file)
    expect(onInspect).not.toHaveBeenCalled()

    await user.dblClick(card)
    expect(onPreview).toHaveBeenCalledWith(file)
  })

  it("inspects on single click in mobile mode and on Enter in trash view", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onSelectFile = vi.fn()
    const onInspect = vi.fn()
    const onPreview = vi.fn()

    const { rerender } = render(
      <FilesGridView
        files={[file]}
        isMobile
        showOwnerTypeColumn={false}
        isTrashView={false}
        canMutateFile={() => false}
        onSelectFile={onSelectFile}
        onPreview={onPreview}
        onDownload={vi.fn()}
        onInspect={onInspect}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    const card = screen.getByTitle("banner.png").closest("[tabindex='0']") as HTMLElement
    await user.click(card)
    expect(onInspect).toHaveBeenCalledWith(file)

    onInspect.mockClear()
    rerender(
      <FilesGridView
        files={[file]}
        isMobile={false}
        showOwnerTypeColumn={false}
        isTrashView
        canMutateFile={() => false}
        onSelectFile={onSelectFile}
        onPreview={onPreview}
        onDownload={vi.fn()}
        onInspect={onInspect}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    const trashCard = screen.getByTitle("banner.png").closest("[tabindex='0']") as HTMLElement
    trashCard.focus()
    await user.keyboard("{Enter}")
    expect(onInspect).toHaveBeenCalledWith(file)
    expect(onPreview).not.toHaveBeenCalled()
  })
})
