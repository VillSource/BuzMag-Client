// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FileDetailsSheet } from "./file-details-sheet"

const mockDetailQuery = vi.hoisted(() => ({
  data: undefined as NormalizedFileAsset | undefined,
  isLoading: false,
}))

vi.mock("@/hooks/use-files-queries", () => ({
  useFileMetadataDetailQuery: () => mockDetailQuery,
}))

vi.mock("@/components/files/file-thumbnail", () => ({
  FileThumbnail: ({ file }: { file: NormalizedFileAsset }) => (
    <div data-testid="file-thumbnail">{file.originalFileName}</div>
  ),
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "spec.pdf",
    contentType: "application/pdf",
    sizeBytes: 4096,
    visibility: "Public",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: "https://cdn.example.com/spec.pdf",
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Document",
    ...overrides,
  }
}

beforeEach(() => {
  mockDetailQuery.data = undefined
  mockDetailQuery.isLoading = false
})

afterEach(() => {
  cleanup()
})

describe("FileDetailsSheet", () => {
  it("stays closed when file is null on both desktop and mobile", () => {
    const props = {
      file: null,
      isTrashView: false,
      canMutate: true,
      isUpdatingVisibility: false,
      onOpenChange: vi.fn(),
      onPreview: vi.fn(),
      onDownload: vi.fn(),
      onCopyPublicUrl: vi.fn(),
      onToggleVisibility: vi.fn(),
      onRequestDelete: vi.fn(),
      onRestore: vi.fn(),
    }

    const { rerender } = render(<FileDetailsSheet isMobile={false} {...props} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    rerender(<FileDetailsSheet isMobile {...props} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders desktop sheet with quick actions and footer mutations", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onPreview = vi.fn()
    const onCopyPublicUrl = vi.fn()
    const onToggleVisibility = vi.fn()
    const onRequestDelete = vi.fn()

    render(
      <FileDetailsSheet
        isMobile={false}
        file={file}
        isTrashView={false}
        canMutate
        isUpdatingVisibility={false}
        onOpenChange={vi.fn()}
        onPreview={onPreview}
        onDownload={vi.fn()}
        onCopyPublicUrl={onCopyPublicUrl}
        onToggleVisibility={onToggleVisibility}
        onRequestDelete={onRequestDelete}
        onRestore={vi.fn()}
      />
    )

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Document · 4.00 KB")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Preview" }))
    await user.click(screen.getByRole("button", { name: "Copy link" }))
    await user.click(screen.getByRole("button", { name: "Make Private" }))
    await user.click(screen.getByRole("button", { name: "Trash" }))

    expect(onPreview).toHaveBeenCalledWith(file)
    expect(onCopyPublicUrl).toHaveBeenCalledWith(file)
    expect(onToggleVisibility).toHaveBeenCalledWith(file, "Private")
    expect(onRequestDelete).toHaveBeenCalledWith(file)
  })

  it("renders mobile drawer and prefers hydrated detail query data", () => {
    const baseFile = makeFile({ originalFileName: "old.pdf", category: null })
    mockDetailQuery.data = makeFile({
      originalFileName: "fresh-name.pdf",
      category: "Document",
      deletedOnUtc: "2026-02-01T00:00:00Z",
    })

    render(
      <FileDetailsSheet
        isMobile
        file={baseFile}
        isTrashView={false}
        canMutate
        isUpdatingVisibility={false}
        onOpenChange={vi.fn()}
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    expect(screen.getByRole("heading", { name: "fresh-name.pdf" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Preview" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Restore file" })).toBeInTheDocument()
  })

  it("falls back to 'File' label when category is null", () => {
    render(
      <FileDetailsSheet
        isMobile={false}
        file={makeFile({ category: null })}
        isTrashView={false}
        canMutate={false}
        isUpdatingVisibility={false}
        onOpenChange={vi.fn()}
        onPreview={vi.fn()}
        onDownload={vi.fn()}
        onCopyPublicUrl={vi.fn()}
        onToggleVisibility={vi.fn()}
        onRequestDelete={vi.fn()}
        onRestore={vi.fn()}
      />
    )

    expect(screen.getByText("File · 4.00 KB")).toBeInTheDocument()
  })
})
