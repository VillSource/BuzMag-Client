// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  FileDetailsFooter,
  FileDetailsProperties,
  FileDetailsQuickActions,
} from "./file-details-sections"

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-123",
    originalFileName: "diagram.png",
    contentType: "image/png",
    sizeBytes: 1536,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "user-123",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Image",
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("FileDetailsProperties", () => {
  it("renders loading skeletons when isLoading is true", () => {
    const { container } = render(<FileDetailsProperties file={makeFile()} isLoading />)

    expect(screen.queryByText("Resource (Owner Type)")).not.toBeInTheDocument()
    expect(container.querySelectorAll("[data-slot='skeleton']")).toHaveLength(10)
  })

  it("renders full metadata including optional deleted timestamp and public URL", () => {
    render(
      <FileDetailsProperties
        file={makeFile({
          ownerId: null,
          visibility: "Public",
          publicUrl: "https://cdn.example.com/diagram.png",
          deletedOnUtc: "2026-02-01T12:00:00Z",
        })}
        isLoading={false}
      />
    )

    expect(screen.getByText("Resource (Owner Type)")).toBeInTheDocument()
    expect(screen.getByText("Personal")).toBeInTheDocument()
    expect(screen.getByText("—")).toBeInTheDocument()
    expect(screen.getByText("image/png")).toBeInTheDocument()
    expect(screen.getByText(/1,536 bytes/)).toBeInTheDocument()
    expect(screen.getByText("Deleted")).toBeInTheDocument()
    expect(screen.getByText("https://cdn.example.com/diagram.png")).toBeInTheDocument()
  })

  it("omits deleted and public URL rows when absent", () => {
    render(<FileDetailsProperties file={makeFile()} isLoading={false} />)

    expect(screen.queryByText("Deleted")).not.toBeInTheDocument()
    expect(screen.queryByText("Public URL")).not.toBeInTheDocument()
  })
})

describe("FileDetailsQuickActions", () => {
  it("invokes Preview and Download callbacks and hides Copy link for private files", async () => {
    const user = userEvent.setup()
    const file = makeFile({ visibility: "Private", publicUrl: "https://example.com/a" })
    const onPreview = vi.fn()
    const onDownload = vi.fn()
    const onCopyPublicUrl = vi.fn()

    render(
      <FileDetailsQuickActions
        file={file}
        onPreview={onPreview}
        onDownload={onDownload}
        onCopyPublicUrl={onCopyPublicUrl}
      />
    )

    await user.click(screen.getByRole("button", { name: "Preview" }))
    await user.click(screen.getByRole("button", { name: "Download" }))

    expect(onPreview).toHaveBeenCalledWith(file)
    expect(onDownload).toHaveBeenCalledWith(file)
    expect(screen.queryByRole("button", { name: "Copy link" })).not.toBeInTheDocument()
  })

  it("shows Copy link only for public files with a publicUrl and disables Download while downloading", async () => {
    const user = userEvent.setup()
    const file = makeFile({
      visibility: "Public",
      publicUrl: "https://cdn.example.com/public.png",
    })
    const onCopyPublicUrl = vi.fn()

    render(
      <FileDetailsQuickActions
        file={file}
        isDownloading
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onCopyPublicUrl={onCopyPublicUrl}
      />
    )

    expect(screen.getByRole("button", { name: /Download/i })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Copy link" }))
    expect(onCopyPublicUrl).toHaveBeenCalledWith(file)
  })
})

describe("FileDetailsFooter", () => {
  it("renders Restore button in trash view and respects isRestoring", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onRestore = vi.fn()

    const { rerender } = render(
      <Sheet open>
        <SheetContent>
          <FileDetailsFooter
            file={file}
            isTrashView
            canMutate={false}
            isUpdatingVisibility={false}
            onToggleVisibility={vi.fn()}
            onRequestDelete={vi.fn()}
            onRestore={onRestore}
          />
        </SheetContent>
      </Sheet>
    )

    await user.click(screen.getByRole("button", { name: "Restore file" }))
    expect(onRestore).toHaveBeenCalledWith(file)

    rerender(
      <Sheet open>
        <SheetContent>
          <FileDetailsFooter
            file={file}
            isTrashView
            canMutate={false}
            isUpdatingVisibility={false}
            isRestoring
            onToggleVisibility={vi.fn()}
            onRequestDelete={vi.fn()}
            onRestore={onRestore}
          />
        </SheetContent>
      </Sheet>
    )

    expect(screen.getByRole("button", { name: /Restore file/i })).toBeDisabled()
  })

  it("returns null for read-only non-trash files", () => {
    const { container } = render(
      <FileDetailsFooter
        file={makeFile()}
        isTrashView={false}
        canMutate={false}
        isUpdatingVisibility={false}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it("toggles visibility and requests delete in drawer variant", async () => {
    const user = userEvent.setup()
    const file = makeFile({ visibility: "Public" })
    const onToggleVisibility = vi.fn()
    const onRequestDelete = vi.fn()

    render(
      <Drawer open>
        <DrawerContent>
          <FileDetailsFooter
            file={file}
            isTrashView={false}
            canMutate
            isUpdatingVisibility={false}
            variant="drawer"
            onToggleVisibility={onToggleVisibility}
            onRequestDelete={onRequestDelete}
            onRestore={vi.fn()}
          />
        </DrawerContent>
      </Drawer>
    )

    await user.click(screen.getByRole("button", { name: "Make Private" }))
    expect(onToggleVisibility).toHaveBeenCalledWith(file, "Private")

    await user.click(screen.getByRole("button", { name: "Trash" }))
    expect(onRequestDelete).toHaveBeenCalledWith(file)
  })

  it("disables visibility toggle while updating visibility", () => {
    render(
      <Sheet open>
        <SheetContent>
          <FileDetailsFooter
            file={makeFile({ visibility: "Private" })}
            isTrashView={false}
            canMutate
            isUpdatingVisibility
            onToggleVisibility={vi.fn()}
            onRequestDelete={vi.fn()}
            onRestore={vi.fn()}
          />
        </SheetContent>
      </Sheet>
    )

    expect(screen.getByRole("button", { name: /Make Public/i })).toBeDisabled()
  })
})
