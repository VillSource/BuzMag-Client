// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FileItemActionsMenu } from "./file-item-actions-menu"

const mockIsMobile = vi.hoisted(() => ({ value: false }))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockIsMobile.value,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "notes.txt",
    contentType: "text/plain",
    sizeBytes: 512,
    visibility: "Public",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: "https://cdn.example.com/notes.txt",
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Document",
    ...overrides,
  }
}

beforeEach(() => {
  mockIsMobile.value = false
})

afterEach(() => {
  cleanup()
})

describe("FileItemActionsMenu", () => {
  it("opens desktop dropdown menu and invokes standard actions while stopping propagation", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onParentClick = vi.fn()
    const onPreview = vi.fn()
    const onCopyPublicUrl = vi.fn()
    const onToggleVisibility = vi.fn()
    const onRequestDelete = vi.fn()

    render(
      <div onClick={onParentClick}>
        <FileItemActionsMenu
          file={file}
          isTrashView={false}
          canMutate
          onPreview={onPreview}
          onDownload={vi.fn()}
          onInspect={vi.fn()}
          onCopyPublicUrl={onCopyPublicUrl}
          onToggleVisibility={onToggleVisibility}
          onRequestDelete={onRequestDelete}
          onRestore={vi.fn()}
        />
      </div>
    )

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    expect(onParentClick).not.toHaveBeenCalled()

    await user.click(await screen.findByRole("menuitem", { name: "Preview" }))
    expect(onPreview).toHaveBeenCalledWith(file)

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    await user.click(await screen.findByRole("menuitem", { name: "Copy public link" }))
    expect(onCopyPublicUrl).toHaveBeenCalledWith(file)

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    await user.click(await screen.findByRole("menuitem", { name: "Make Private" }))
    expect(onToggleVisibility).toHaveBeenCalledWith(file, "Private")

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    await user.click(await screen.findByRole("menuitem", { name: "Move to Trash" }))
    expect(onRequestDelete).toHaveBeenCalledWith(file)
  })

  it("hides mutation and copy-link items for read-only private files on desktop", async () => {
    const user = userEvent.setup()
    render(
      <FileItemActionsMenu
        file={makeFile({ visibility: "Private", publicUrl: null })}
        isTrashView={false}
        canMutate={false}
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onInspect={vi.fn()}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    expect(screen.queryByRole("menuitem", { name: "Copy public link" })).not.toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: /Make/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Move to Trash" })).not.toBeInTheDocument()
  })

  it("shows only details and restore in desktop trash view", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onRestore = vi.fn()

    render(
      <FileItemActionsMenu
        file={file}
        isTrashView
        canMutate={false}
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onInspect={vi.fn()}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={onRestore}
      />
    )

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    expect(await screen.findByRole("menuitem", { name: "File details" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: "Preview" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("menuitem", { name: "Restore file" }))
    expect(onRestore).toHaveBeenCalledWith(file)
  })

  it("opens mobile bottom drawer instead of dropdown when isMobile is true", async () => {
    mockIsMobile.value = true
    const user = userEvent.setup()
    const file = makeFile()
    const onInspect = vi.fn()
    const onParentClick = vi.fn()

    render(
      <div onClick={onParentClick}>
        <FileItemActionsMenu
          file={file}
          isTrashView={false}
          canMutate
          onPreview={vi.fn()}
          onDownload={vi.fn()}
          onInspect={onInspect}
          onCopyPublicUrl={vi.fn()}
          onToggleVisibility={vi.fn()}
          onRequestDelete={vi.fn()}
          onRestore={vi.fn()}
        />
      </div>
    )

    await user.click(screen.getByRole("button", { name: "Actions for notes.txt" }))
    expect(onParentClick).not.toHaveBeenCalled()
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Details" }))
    expect(onInspect).toHaveBeenCalledWith(file)
  })
})
