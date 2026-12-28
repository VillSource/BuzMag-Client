// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatAttachmentPreviewModal } from "@/components/chat/chat-attachment-preview-modal"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

const useChatFileMetadataMock = vi.fn(() => ({
  data: undefined as NormalizedFileAsset | undefined,
}))

vi.mock("@/hooks/use-chat-attachment-download", () => ({
  useChatFileMetadata: (id: string | undefined, enabled: boolean) =>
    useChatFileMetadataMock(id, enabled),
}))

vi.mock("@/components/files/file-preview-dialog", () => ({
  FilePreviewDialog: ({
    file,
    subtitle,
    isDownloading,
    onOpenChange,
    onDownload,
  }: {
    file: NormalizedFileAsset | null
    subtitle?: string
    isDownloading?: boolean
    onOpenChange: (open: boolean) => void
    onDownload: (file: NormalizedFileAsset) => void
  }) =>
    file ? (
      <div data-testid="file-preview-dialog">
        <span>{file.publicUrl}</span>
        <span>{subtitle}</span>
        <span>{isDownloading ? "downloading" : "idle"}</span>
        <button type="button" onClick={() => onDownload(file)}>
          Download
        </button>
        <button type="button" onClick={() => onOpenChange(false)}>
          Close
        </button>
      </div>
    ) : null,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    originalFileName: "photo.png",
    contentType: "image/png",
    sizeBytes: 2048,
    publicUrl: "https://cdn.example.com/local.png",
    ...overrides,
  } as NormalizedFileAsset
}

describe("ChatAttachmentPreviewModal", () => {
  afterEach(() => {
    cleanup()
    useChatFileMetadataMock.mockReset()
    useChatFileMetadataMock.mockReturnValue({ data: undefined })
  })

  it("renders nothing when file is null and disables metadata query", () => {
    render(<ChatAttachmentPreviewModal file={null} onOpenChange={vi.fn()} onDownload={vi.fn()} />)

    expect(screen.queryByTestId("file-preview-dialog")).not.toBeInTheDocument()
    expect(useChatFileMetadataMock).toHaveBeenCalledWith(undefined, false)
  })

  it("merges server metadata while preserving local publicUrl and positive sizeBytes fallback", async () => {
    const user = userEvent.setup()
    const onDownload = vi.fn()
    const onOpenChange = vi.fn()
    const localFile = makeFile({ sizeBytes: 4096, publicUrl: "https://cdn.example.com/local.png" })

    useChatFileMetadataMock.mockReturnValue({
      data: makeFile({ sizeBytes: 0, publicUrl: null as unknown as string }),
    })

    render(
      <ChatAttachmentPreviewModal
        file={localFile}
        isDownloading
        onOpenChange={onOpenChange}
        onDownload={onDownload}
      />
    )

    expect(screen.getByText("https://cdn.example.com/local.png")).toBeInTheDocument()
    expect(screen.getByText("4.00 KB")).toBeInTheDocument()
    expect(screen.getByText("downloading")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Download" }))
    expect(onDownload).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "file-1",
        publicUrl: "https://cdn.example.com/local.png",
        sizeBytes: 4096,
      })
    )

    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
