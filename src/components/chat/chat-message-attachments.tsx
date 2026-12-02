import * as React from "react"
import { DownloadIcon, EyeIcon, RefreshCwIcon } from "lucide-react"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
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
  isDownloading,
  onPreview,
  onDownload,
}: {
  attachment: NormalizedChatAttachment
  isDownloading: boolean
  onPreview: (att: NormalizedChatAttachment) => void
  onDownload: (att: NormalizedChatAttachment) => void
}) {
  const { url, isLoading } = useChatAttachmentInlineUrl(attachment, true)
  const [loaded, setLoaded] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const [retryKey, setRetryKey] = React.useState(0)

  return (
    <div className="group relative w-60 max-w-full overflow-hidden rounded-xl border bg-muted/30">
      <div className="relative h-40 w-full bg-muted/40">
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-muted-foreground">
            <span className="truncate max-w-full">Image failed to load</span>
            <button
              type="button"
              onClick={() => {
                setFailed(false)
                setLoaded(false)
                setRetryKey((k) => k + 1)
              }}
              className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-[11px] text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCwIcon className="size-3" />
              Retry
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label={`Preview ${attachment.originalFileName}`}
            onClick={() => onPreview(attachment)}
            className="relative block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            {(isLoading || !loaded || !url) && (
              <Skeleton className="absolute inset-0 size-full rounded-none" />
            )}
            {url && (
              <img
                key={`${url}-${retryKey}`}
                src={url}
                alt={attachment.originalFileName}
                onLoad={() => setLoaded(true)}
                onError={() => setFailed(true)}
                className={`h-full w-full object-cover transition-all duration-200 group-hover:scale-[1.02] ${
                  loaded ? "opacity-100" : "opacity-0"
                }`}
              />
            )}
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 bg-background/90 px-2.5 py-1.5 text-xs backdrop-blur-xs">
        <span className="min-w-0 truncate font-medium">
          {attachment.originalFileName}
        </span>
        <button
          type="button"
          disabled={isDownloading}
          onClick={() => onDownload(attachment)}
          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          aria-label={`Download ${attachment.originalFileName}`}
        >
          {isDownloading ? (
            <Spinner className="size-3.5" />
          ) : (
            <DownloadIcon className="size-3.5" />
          )}
        </button>
      </div>
    </div>
  )
}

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
    <Attachment size="sm" className="max-w-full">
      <AttachmentMedia>
        <FileTypeIcon
          fileName={attachment.originalFileName}
          category={category}
          size="sm"
        />
      </AttachmentMedia>
      <AttachmentContent className="min-w-0">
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
    <AttachmentGroup className="max-w-full flex-wrap overflow-visible">
      {attachments.map((att) =>
        isImageFile(att.originalFileName, att.contentType) ? (
          <ImageAttachmentTile
            key={att.id}
            attachment={att}
            isDownloading={downloadingId === att.id}
            onPreview={onPreviewAttachment}
            onDownload={handleDownload}
          />
        ) : (
          <FileAttachmentChip
            key={att.id}
            attachment={att}
            isDownloading={downloadingId === att.id}
            onPreview={onPreviewAttachment}
            onDownload={handleDownload}
          />
        )
      )}
    </AttachmentGroup>
  )
}
