// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ChatMessageAttachments } from "@/components/chat/chat-message-attachments"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"

const downloadMutate = vi.fn()

vi.mock("@/hooks/use-chat-attachment-download", () => ({
  useChatFileMetadata: () => ({ data: undefined }),
  resolveAttachmentMetadata: (att: NormalizedChatAttachment) => ({
    fileName: att.originalFileName,
    contentType: att.contentType,
    sizeBytes: att.sizeBytes ?? 1024,
  }),
}))

vi.mock("@/hooks/use-chat-attachments", () => ({
  useDownloadChatAttachmentMutation: () => ({
    mutate: downloadMutate,
  }),
}))

vi.mock("@/components/chat/chat-image-attachments", () => ({
  ImageAttachmentGrid: ({ images }: { images: NormalizedChatAttachment[] }) =>
    images.length > 0 ? <div data-testid="image-grid">{images.length} images</div> : null,
}))

describe("ChatMessageAttachments", () => {
  beforeEach(() => {
    downloadMutate.mockClear()
  })

  afterEach(cleanup)

  it("returns null when attachments is empty", () => {
    const { container } = render(
      <ChatMessageAttachments attachments={[]} onPreviewAttachment={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("splits images from files and triggers preview and download for file chips", async () => {
    const user = userEvent.setup()
    const onPreview = vi.fn()
    const docAtt = {
      id: "doc-1",
      fileAssetId: "asset-doc-1",
      originalFileName: "spec.pdf",
      contentType: "application/pdf",
      sizeBytes: 2048,
    } as NormalizedChatAttachment
    const imgAtt = {
      id: "img-1",
      fileAssetId: "asset-img-1",
      originalFileName: "shot.png",
      contentType: "image/png",
      sizeBytes: 4096,
    } as NormalizedChatAttachment

    render(
      <ChatMessageAttachments attachments={[imgAtt, docAtt]} onPreviewAttachment={onPreview} />
    )

    expect(screen.getByTestId("image-grid")).toHaveTextContent("1 images")
    expect(screen.getByText("spec.pdf")).toBeInTheDocument()

    const previewButtons = screen.getAllByRole("button", { name: "Preview spec.pdf" })
    await user.click(previewButtons[0])
    expect(onPreview).toHaveBeenCalledWith(docAtt)

    await user.click(screen.getByRole("button", { name: "Download spec.pdf" }))
    expect(downloadMutate).toHaveBeenCalledWith(docAtt, expect.any(Object))
  })
})
