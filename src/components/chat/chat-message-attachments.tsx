import { DownloadIcon, EyeIcon } from "lucide-react"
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
} from "@/components/ui/attachment"
import {
  useChatAttachmentInlineUrl,
  useDownloadChatAttachmentMutation,
} from "@/hooks/use-chat-attachments"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"
import {
  formatFileSize,
  isImageFile,
  isInlinePreviewable,
  resolveFileCategory,
} from "@/lib/files/file-categories"

function ImageAttachmentTile({
  attachment,
  onPreview,
  onDownload,
}: {
  attachment: NormalizedChatAttachment
  onPreview: (att: NormalizedChatAttachment) => void
  onDownload: (att: NormalizedChatAttachment) => void
}) {
  const { url } = useChatAttachmentInlineUrl(attachment, true)

  return (
    <div className="group relative max-w-60 overflow-hidden rounded-xl border bg-muted/30">
      <button
        type="button"
        onClick={() => onPreview(attachment)}
        className="block w-full text-left"
      >
        {url ? (
          <img
            src={url}
            alt={attachment.originalFileName}
            className="max-h-44 w-full object-cover transition-transform group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-32 w-48 items-center justify-center text-xs text-muted-foreground">
            {attachment.originalFileName}
          </div>
        )}
      </button>
      <div className="flex items-center justify-between gap-2 bg-background/90 px-2.5 py-1.5 text-xs backdrop-blur-xs">
        <span className="truncate font-medium">
          {attachment.originalFileName}
        </span>
        <button
          type="button"
          onClick={() => onDownload(attachment)}
          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label={`Download ${attachment.originalFileName}`}
        >
          <DownloadIcon className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

function FileAttachmentChip({
  attachment,
  onPreview,
  onDownload,
}: {
  attachment: NormalizedChatAttachment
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
    <Attachment size="sm">
      <AttachmentMedia>
        <FileTypeIcon
          fileName={attachment.originalFileName}
          category={category}
          size="sm"
        />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{attachment.originalFileName}</AttachmentTitle>
        <AttachmentDescription>
          {formatFileSize(attachment.sizeBytes)}
        </AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions>
        {canPreview && (
          <AttachmentAction
            onClick={() => onPreview(attachment)}
            aria-label={`Preview ${attachment.originalFileName}`}
          >
            <EyeIcon />
          </AttachmentAction>
        )}
        <AttachmentAction
          onClick={() => onDownload(attachment)}
          aria-label={`Download ${attachment.originalFileName}`}
        >
          <DownloadIcon />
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

  if (attachments.length === 0) {
    return null
  }

  return (
    <AttachmentGroup className="flex-wrap overflow-visible">
      {attachments.map((att) =>
        isImageFile(att.originalFileName, att.contentType) ? (
          <ImageAttachmentTile
            key={att.id}
            attachment={att}
            onPreview={onPreviewAttachment}
            onDownload={(item) => downloadMutation.mutate(item)}
          />
        ) : (
          <FileAttachmentChip
            key={att.id}
            attachment={att}
            onPreview={onPreviewAttachment}
            onDownload={(item) => downloadMutation.mutate(item)}
          />
        )
      )}
    </AttachmentGroup>
  )
}
