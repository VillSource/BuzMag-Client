// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FilePreviewDialog } from "./file-preview-dialog"

const mockPreviewQuery = vi.hoisted(() => ({
  data: undefined as string | undefined,
  isLoading: false,
  error: null as unknown,
  refetch: vi.fn(),
}))

const mockUseFileInlinePreviewUrlQuery = vi.hoisted(() => vi.fn(() => mockPreviewQuery))

vi.mock("@/hooks/use-files-queries", () => ({
  useFileInlinePreviewUrlQuery: mockUseFileInlinePreviewUrlQuery,
}))

vi.mock("@/components/files/file-preview-viewport", () => ({
  FilePreviewViewport: ({
    previewUrl,
    isLoading,
  }: {
    previewUrl: string | null
    isLoading: boolean
  }) => <div data-testid="preview-viewport">{isLoading ? "loading" : (previewUrl ?? "none")}</div>,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "image.png",
    contentType: "image/png",
    sizeBytes: 1024,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Image",
    ...overrides,
  }
}

beforeEach(() => {
  mockPreviewQuery.data = "https://signed.example.com/image.png"
  mockPreviewQuery.isLoading = false
  mockPreviewQuery.error = null
  mockPreviewQuery.refetch.mockReset()
  mockUseFileInlinePreviewUrlQuery.mockClear()
})

afterEach(() => {
  cleanup()
})

describe("FilePreviewDialog", () => {
  it("stays closed when file is null", () => {
    render(<FilePreviewDialog file={null} onOpenChange={vi.fn()} onDownload={vi.fn()} />)

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("uses publicUrl directly without enabling presigned URL query", () => {
    render(
      <FilePreviewDialog
        file={makeFile({
          visibility: "Public",
          publicUrl: "https://cdn.example.com/public.png",
        })}
        subtitle="Custom subtitle"
        onOpenChange={vi.fn()}
        onDownload={vi.fn()}
      />
    )

    expect(screen.getByText("Custom subtitle")).toBeInTheDocument()
    expect(screen.getByTestId("preview-viewport")).toHaveTextContent(
      "https://cdn.example.com/public.png"
    )
    expect(mockUseFileInlinePreviewUrlQuery).toHaveBeenCalledWith({
      fileId: "file-1",
      enabled: false,
    })
    expect(screen.getByRole("link", { name: "Open in new tab" })).toHaveAttribute(
      "href",
      "https://cdn.example.com/public.png"
    )
  })

  it("supports keyboard and button prev/next navigation for images", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    const onDownload = vi.fn()
    const file = makeFile()

    render(
      <FilePreviewDialog
        file={file}
        onOpenChange={vi.fn()}
        onDownload={onDownload}
        onNavigate={onNavigate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Previous file" }))
    await user.click(screen.getByRole("button", { name: "Next file" }))
    fireEvent.keyDown(window, { key: "ArrowLeft" })
    fireEvent.keyDown(window, { key: "ArrowRight" })

    expect(onNavigate).toHaveBeenNthCalledWith(1, "prev")
    expect(onNavigate).toHaveBeenNthCalledWith(2, "next")
    expect(onNavigate).toHaveBeenNthCalledWith(3, "prev")
    expect(onNavigate).toHaveBeenNthCalledWith(4, "next")

    await user.click(screen.getByRole("button", { name: "Download" }))
    expect(onDownload).toHaveBeenCalledWith(file)
  })

  it("hides prev/next navigation and ignores Arrow keys for PDF files", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()

    render(
      <FilePreviewDialog
        file={makeFile({
          originalFileName: "contract.pdf",
          contentType: "application/pdf",
          category: "Document",
        })}
        onOpenChange={vi.fn()}
        onDownload={vi.fn()}
        onNavigate={onNavigate}
      />
    )

    expect(screen.queryByRole("button", { name: "Previous file" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Next file" })).not.toBeInTheDocument()

    await user.keyboard("{ArrowLeft}")
    await user.keyboard("{ArrowRight}")
    expect(onNavigate).not.toHaveBeenCalled()
  })

  it("renders default subtitle and disables Download while downloading", () => {
    render(
      <FilePreviewDialog
        file={makeFile({ visibility: "Private", publicUrl: null })}
        isDownloading
        onOpenChange={vi.fn()}
        onDownload={vi.fn()}
      />
    )

    expect(screen.getByText("Personal · 1.00 KB · Private")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled()
  })
})
