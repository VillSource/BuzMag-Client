// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ImageAttachmentGrid } from "@/components/chat/chat-image-attachments"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"

vi.mock("@/hooks/use-chat-attachments", () => ({
  useChatAttachmentInlineUrl: (att: NormalizedChatAttachment) => ({
    url: `https://cdn.example.com/${att.originalFileName}`,
    isLoading: false,
  }),
}))

vi.mock("@/lib/files/thumbnail-downscaler", () => ({
  getThumbnailMaxDimension: () => 512,
  getCachedDownscaledThumbnail: () => null,
  downscaleThumbnailFromUrl: vi.fn(({ sourceUrl }: { sourceUrl: string }) =>
    Promise.resolve({ src: sourceUrl })
  ),
}))

function makeImage(id: string, name: string): NormalizedChatAttachment {
  return {
    id,
    fileAssetId: `asset-${id}`,
    originalFileName: name,
    contentType: "image/png",
    sizeBytes: 1024,
  } as NormalizedChatAttachment
}

describe("ImageAttachmentGrid", () => {
  afterEach(cleanup)

  it("renders nothing when images array is empty", () => {
    const { container } = render(
      <ImageAttachmentGrid
        images={[]}
        downloadingId={null}
        onPreview={vi.fn()}
        onDownload={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders single image, supports preview, reveals download button after load, and handles error retry", async () => {
    const user = userEvent.setup()
    const onPreview = vi.fn()
    const onDownload = vi.fn()
    const imgAtt = makeImage("1", "cat.png")

    render(
      <ImageAttachmentGrid
        images={[imgAtt]}
        downloadingId={null}
        onPreview={onPreview}
        onDownload={onDownload}
      />
    )

    const previewBtn = screen.getByRole("button", { name: "Preview cat.png" })
    await user.click(previewBtn)
    expect(onPreview).toHaveBeenCalledWith(imgAtt)

    // Download button hidden until image loads
    expect(screen.queryByRole("button", { name: "Download cat.png" })).not.toBeInTheDocument()

    const imgEl = screen.getByAltText("cat.png")
    fireEvent.load(imgEl)
    const downloadBtn = screen.getByRole("button", { name: "Download cat.png" })
    await user.click(downloadBtn)
    expect(onDownload).toHaveBeenCalledWith(imgAtt)

    fireEvent.error(imgEl)
    expect(screen.getByText("Image failed to load")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(screen.getByAltText("cat.png")).toBeInTheDocument()
  })

  it("renders multiple images in a 2-column grid", () => {
    render(
      <ImageAttachmentGrid
        images={[makeImage("1", "a.png"), makeImage("2", "b.png"), makeImage("3", "c.png")]}
        downloadingId="2"
        onPreview={vi.fn()}
        onDownload={vi.fn()}
      />
    )

    expect(screen.getByAltText("a.png")).toBeInTheDocument()
    expect(screen.getByAltText("b.png")).toBeInTheDocument()
    expect(screen.getByAltText("c.png")).toBeInTheDocument()
  })
})
