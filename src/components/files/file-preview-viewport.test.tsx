// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FilePreviewViewport } from "./file-preview-viewport"

vi.mock("@/components/kibo-ui/image-zoom", () => ({
  ImageZoom: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="image-zoom">{children}</div>
  ),
}))

vi.mock("@/components/files/pdf-preview-viewer", () => ({
  default: ({ previewUrl }: { previewUrl: string }) => (
    <div data-testid="pdf-viewer">{previewUrl}</div>
  ),
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "photo.png",
    contentType: "image/png",
    sizeBytes: 2048,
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

afterEach(() => {
  cleanup()
})

describe("FilePreviewViewport", () => {
  it("renders unsupported state for non-previewable files", async () => {
    const user = userEvent.setup()
    const file = makeFile({
      originalFileName: "archive.zip",
      contentType: "application/zip",
      category: "Archive",
    })
    const onDownload = vi.fn()

    render(
      <FilePreviewViewport
        file={file}
        previewUrl="https://cdn.example.com/archive.zip"
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        onDownload={onDownload}
      />
    )

    expect(
      screen.getByText("Browser preview is not available for this file type")
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Download file" }))
    expect(onDownload).toHaveBeenCalledWith(file)
  })

  it("renders loading state when isLoading is true", () => {
    render(
      <FilePreviewViewport
        file={makeFile()}
        previewUrl={null}
        isLoading
        error={null}
        onRetry={vi.fn()}
        onDownload={vi.fn()}
      />
    )

    expect(screen.getByText("Preparing preview...")).toBeInTheDocument()
  })

  it("renders unavailable state when error exists or previewUrl is null", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <FilePreviewViewport
        file={makeFile()}
        previewUrl={null}
        isLoading={false}
        error={new Error("Network failure")}
        onRetry={onRetry}
        onDownload={vi.fn()}
      />
    )

    expect(screen.getByText("Preview unavailable")).toBeInTheDocument()
    expect(screen.getByText("Network failure")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("handles image load, error fallback, retry, and download", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onDownload = vi.fn()

    render(
      <FilePreviewViewport
        file={file}
        previewUrl="https://cdn.example.com/photo.png"
        isLoading={false}
        error={null}
        fullScreen
        onRetry={vi.fn()}
        onDownload={onDownload}
      />
    )

    const img = screen.getByRole("img", { name: "photo.png" })
    expect(img).toHaveClass("opacity-0")

    fireEvent.load(img)
    expect(img).toHaveClass("opacity-100")

    fireEvent.error(img)
    expect(screen.getByText("Image failed to load")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Download" }))
    expect(onDownload).toHaveBeenCalledWith(file)

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(screen.getByRole("img", { name: "photo.png" })).toBeInTheDocument()
  })

  it("renders lazy pdf viewer for PDF files", async () => {
    render(
      <FilePreviewViewport
        file={makeFile({
          originalFileName: "manual.pdf",
          contentType: "application/pdf",
          category: "Document",
        })}
        previewUrl="https://cdn.example.com/manual.pdf"
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        onDownload={vi.fn()}
      />
    )

    expect(await screen.findByTestId("pdf-viewer")).toHaveTextContent(
      "https://cdn.example.com/manual.pdf"
    )
  })
})
