import * as React from "react"
import { DownloadIcon, EyeIcon } from "lucide-react"
import { ImageAttachmentGrid } from "@/components/chat/chat-image-attachments"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/components/ui/attachment"
import { Spinner } from "@/components/ui/spinner"
import { useDownloadChatAttachmentMutation } from "@/hooks/use-chat-attachments"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"
import {
  formatFileSize,
  isImageFile,
  isInlinePreviewable,
  resolveFileCategory,
} from "@/lib/files/file-categories"

function FileAttachmentChip({
  attachment,
  isDownloading,
  onPreview,
  onDownload,
}: {
  attachment: NormalizedChatAttachment
  isDownloading: boolean
  onPreview: (att: NormalizedChatAttachment) => void
  onDownload: (att: NormalizedChatAttachment) => void
}) {
  const category = resolveFileCategory(
    attachment.originalFileName,
    attachment.contentType
  )
  const canPreview = isInlinePreviewable(
    attachment.originalFileName,
    attachment.contentType
  )

  return (
    <Attachment size="sm" className="w-72 max-w-full flex-nowrap sm:w-80">
      {canPreview && (
        <AttachmentTrigger
          className="cursor-pointer"
          onClick={() => onPreview(attachment)}
          aria-label={`Preview ${attachment.originalFileName}`}
        />
      )}
      <AttachmentMedia>
        <FileTypeIcon
          fileName={attachment.originalFileName}
          category={category}
          size="sm"
        />
      </AttachmentMedia>
      <AttachmentContent className="min-w-0">
        <AttachmentTitle
          title={attachment.originalFileName}
          className="line-clamp-2 whitespace-normal break-words [overflow-wrap:anywhere]"
        >
          {attachment.originalFileName}
        </AttachmentTitle>
        <AttachmentDescription>
          {formatFileSize(attachment.sizeBytes)}
        </AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions className="shrink-0">
        {canPreview && (
          <AttachmentAction
            onClick={() => onPreview(attachment)}
            aria-label={`Preview ${attachment.originalFileName}`}
          >
            <EyeIcon />
          </AttachmentAction>
        )}
        <AttachmentAction
          disabled={isDownloading}
          onClick={() => onDownload(attachment)}
          aria-label={`Download ${attachment.originalFileName}`}
        >
          {isDownloading ? <Spinner className="size-3.5" /> : <DownloadIcon />}
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  )
}

export function ChatMessageAttachments({
  attachments,
  onPreviewAttachment,
}: {
  attachments: NormalizedChatAttachment[]
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}) {
  const downloadMutation = useDownloadChatAttachmentMutation()
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null)

  if (attachments.length === 0) {
    return null
  }

  const images = attachments.filter((att) =>
    isImageFile(att.originalFileName, att.contentType)
  )
  const files = attachments.filter(
    (att) => !isImageFile(att.originalFileName, att.contentType)
  )

  const handleDownload = (item: NormalizedChatAttachment) => {
    if (downloadingId === item.id) {
      return
    }
    setDownloadingId(item.id)
    downloadMutation.mutate(item, {
      onSettled: () =>
        setDownloadingId((cur) => (cur === item.id ? null : cur)),
    })
  }

  return (
    <div className="flex max-w-full min-w-0 flex-col gap-1.5">
      <ImageAttachmentGrid
        images={images}
        downloadingId={downloadingId}
        onDownload={handleDownload}
      />
      {files.length > 0 && (
        <AttachmentGroup className="max-w-full flex-col gap-1.5 overflow-visible py-0">
          {files.map((att) => (
            <FileAttachmentChip
              key={att.id}
              attachment={att}
              isDownloading={downloadingId === att.id}
              onPreview={onPreviewAttachment}
              onDownload={handleDownload}
            />
          ))}
        </AttachmentGroup>
      )}
    </div>
  )
}
