// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { FileUploadQueueItem, type UploadQueueEntry } from "./file-upload-queue-item"

function makeEntry(overrides: Partial<UploadQueueEntry> = {}): UploadQueueEntry {
  return {
    id: "q-1",
    file: new File(["hello"], "report.pdf", { type: "application/pdf" }),
    category: "Document",
    status: "ready",
    progress: 0,
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("FileUploadQueueItem", () => {
  it("renders ready entry with category badge and removable button", async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()

    render(<FileUploadQueueItem entry={makeEntry()} disabled={false} onRemove={onRemove} />)

    expect(screen.getByText("report.pdf")).toBeInTheDocument()
    expect(screen.getByText("Document")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Remove report.pdf" }))
    expect(onRemove).toHaveBeenCalledWith("q-1")
  })

  it.each([
    ["requesting", 10, "Preparing..."],
    ["uploading", 42, "42%"],
    ["finalizing", 95, "Finalizing..."],
  ] as const)(
    "shows busy stage %s with progress bar and hides remove button",
    (status, progress, expectedLabel) => {
      render(
        <FileUploadQueueItem
          entry={makeEntry({ status, progress })}
          disabled={false}
          onRemove={vi.fn()}
        />
      )

      expect(screen.getByText(expectedLabel)).toBeInTheDocument()
      expect(screen.getByRole("progressbar")).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: /Remove/i })).not.toBeInTheDocument()
    }
  )

  it("renders done, invalid, and error statuses with error text", () => {
    const { rerender } = render(
      <FileUploadQueueItem
        entry={makeEntry({ status: "done", progress: 100 })}
        disabled={false}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByText("Uploaded")).toBeInTheDocument()

    rerender(
      <FileUploadQueueItem
        entry={makeEntry({
          status: "invalid",
          error: "File exceeds maximum size",
        })}
        disabled={false}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByText("Invalid")).toBeInTheDocument()
    expect(screen.getByText("File exceeds maximum size")).toBeInTheDocument()

    rerender(
      <FileUploadQueueItem
        entry={makeEntry({
          status: "error",
          error: "Upload failed (500)",
        })}
        disabled={false}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByText("Failed")).toBeInTheDocument()
    expect(screen.getByText("Upload failed (500)")).toBeInTheDocument()
  })

  it("disables remove button when disabled prop is true", () => {
    render(<FileUploadQueueItem entry={makeEntry()} disabled onRemove={vi.fn()} />)
    expect(screen.getByRole("button", { name: "Remove report.pdf" })).toBeDisabled()
  })
})
