// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FilesMobileCardList } from "./files-mobile-card-list"

vi.mock("@/components/files/file-item-actions-menu", () => ({
  FileItemActionsMenu: () => <button type="button">Menu</button>,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Chat",
    ownerId: "r1",
    originalFileName: "receipt.jpg",
    contentType: "image/jpeg",
    sizeBytes: 1024,
    visibility: "Private",
    status: "Quarantined",
    scanStatus: 2,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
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

describe("FilesMobileCardList", () => {
  it("renders metadata badges and triggers select+inspect on click and keyboard", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onSelectFile = vi.fn()
    const onInspect = vi.fn()

    render(
      <FilesMobileCardList
        files={[file]}
        selectedFileId="file-1"
        showOwnerTypeColumn
        isTrashView={false}
        canMutateFile={() => true}
        onSelectFile={onSelectFile}
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onInspect={onInspect}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    expect(screen.getByText("receipt.jpg")).toBeInTheDocument()
    expect(screen.getByText("Chat")).toBeInTheDocument()
    expect(screen.getByText("Quarantined")).toBeInTheDocument()

    const card = screen.getByTitle("receipt.jpg").closest("[tabindex='0']") as HTMLElement
    expect(card).toHaveAttribute("aria-selected", "true")

    await user.click(card)
    expect(onSelectFile).toHaveBeenCalledWith(file)
    expect(onInspect).toHaveBeenCalledWith(file)

    onSelectFile.mockClear()
    onInspect.mockClear()
    card.focus()
    await user.keyboard("{Enter}")
    expect(onSelectFile).toHaveBeenCalledWith(file)
    expect(onInspect).toHaveBeenCalledWith(file)
  })
})
