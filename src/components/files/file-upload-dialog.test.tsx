// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { UploadQueueEntry } from "@/components/files/file-upload-queue-item"
import { FileUploadDialog } from "./file-upload-dialog"

const mockUpload = vi.hoisted(() => ({
  visibility: "Private" as "Private" | "Public",
  setVisibility: vi.fn(),
  isUploading: false,
  queue: [] as UploadQueueEntry[],
  readyCount: 0,
  appendFiles: vi.fn(),
  removeEntry: vi.fn(),
  handleUploadAll: vi.fn(() => Promise.resolve()),
  handleCancelUpload: vi.fn(),
}))

vi.mock("@/hooks/use-file-upload-queue", () => ({
  useFileUploadQueue: () => mockUpload,
}))

beforeEach(() => {
  mockUpload.visibility = "Private"
  mockUpload.setVisibility.mockReset()
  mockUpload.isUploading = false
  mockUpload.queue = []
  mockUpload.readyCount = 0
  mockUpload.appendFiles.mockReset()
  mockUpload.removeEntry.mockReset()
  mockUpload.handleUploadAll.mockClear()
  mockUpload.handleCancelUpload.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("FileUploadDialog", () => {
  it("stays closed when open is false", () => {
    render(
      <FileUploadDialog
        isMobile={false}
        open={false}
        resources={[]}
        defaultOwnerType="Personal"
        ownerId="u1"
        onOpenChange={vi.fn()}
      />
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("disables Upload button when queue has no ready items", () => {
    render(
      <FileUploadDialog
        isMobile={false}
        open
        resources={[]}
        defaultOwnerType="Personal"
        ownerId="u1"
        onOpenChange={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Upload" })).toBeDisabled()
  })

  it("renders queue items and submits upload on desktop", async () => {
    const user = userEvent.setup()
    mockUpload.queue = [
      {
        id: "1",
        file: new File(["abc"], "deck.pdf", { type: "application/pdf" }),
        category: "Document",
        status: "ready",
        progress: 0,
      },
    ]
    mockUpload.readyCount = 1

    render(
      <FileUploadDialog
        isMobile={false}
        open
        resources={[]}
        defaultOwnerType="Personal"
        ownerId="u1"
        onOpenChange={vi.fn()}
      />
    )

    expect(screen.getByText("deck.pdf")).toBeInTheDocument()
    const uploadBtn = screen.getByRole("button", { name: "Upload (1)" })
    expect(uploadBtn).toBeEnabled()

    await user.click(uploadBtn)
    expect(mockUpload.handleUploadAll).toHaveBeenCalledTimes(1)
  })

  it("shows Cancel upload and blocks dismissal while uploading in mobile drawer", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    mockUpload.isUploading = true

    render(
      <FileUploadDialog
        isMobile
        open
        resources={[]}
        defaultOwnerType="Personal"
        ownerId="u1"
        onOpenChange={onOpenChange}
      />
    )

    const cancelUploadBtn = screen.getByRole("button", { name: "Cancel upload" })
    await user.click(cancelUploadBtn)
    expect(mockUpload.handleCancelUpload).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalled()

    await user.keyboard("{Escape}")
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
