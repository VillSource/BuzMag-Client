// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  PreviewCenteredState,
  PreviewLoadingState,
  PreviewUnavailableState,
  UnsupportedPreviewState,
} from "./file-preview-states"

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "archive.zip",
    contentType: "application/zip",
    sizeBytes: 1024,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Archive",
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("PreviewCenteredState", () => {
  it("returns raw child when not fullScreen and wraps when fullScreen", () => {
    const { container, rerender } = render(
      <PreviewCenteredState fullScreen={false}>
        <span>content</span>
      </PreviewCenteredState>
    )
    expect(container.firstElementChild?.tagName).toBe("SPAN")

    rerender(
      <PreviewCenteredState fullScreen>
        <span>content</span>
      </PreviewCenteredState>
    )
    expect(container.firstElementChild?.tagName).toBe("DIV")
  })
})

describe("UnsupportedPreviewState", () => {
  it("shows content type message and invokes onDownload", async () => {
    const user = userEvent.setup()
    const file = makeFile()
    const onDownload = vi.fn()

    render(<UnsupportedPreviewState file={file} fullScreen onDownload={onDownload} />)

    expect(
      screen.getByText("Browser preview is not available for this file type")
    ).toBeInTheDocument()
    expect(screen.getByText(/application\/zip/)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Download file" }))
    expect(onDownload).toHaveBeenCalledWith(file)
  })

  it("disables download button while downloading", () => {
    render(<UnsupportedPreviewState file={makeFile()} isDownloading onDownload={vi.fn()} />)

    expect(screen.getByRole("button", { name: /Download file/i })).toBeDisabled()
  })
})

describe("PreviewUnavailableState", () => {
  it("renders error message and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <PreviewUnavailableState
        error={new Error("Presigned URL expired")}
        fullScreen
        onRetry={onRetry}
      />
    )

    expect(screen.getByText("Preview unavailable")).toBeInTheDocument()
    expect(screen.getByText("Presigned URL expired")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders fallback message when error is null", () => {
    render(<PreviewUnavailableState error={null} onRetry={vi.fn()} />)

    expect(
      screen.getByText("Unable to fetch an inline preview URL for this file.")
    ).toBeInTheDocument()
  })
})

describe("PreviewLoadingState", () => {
  it("renders preparing message in both modes", () => {
    const { rerender } = render(<PreviewLoadingState />)
    expect(screen.getByText("Preparing preview...")).toBeInTheDocument()

    rerender(<PreviewLoadingState fullScreen />)
    expect(screen.getByText("Preparing preview...")).toBeInTheDocument()
  })
})
