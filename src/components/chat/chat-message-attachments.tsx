import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
import {
  resolveAttachmentMetadata,
  useChatFileMetadata,
} from "@/hooks/use-chat-attachment-download"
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
}: Readonly<{
  attachment: NormalizedChatAttachment
  isDownloading: boolean
  onPreview: (att: NormalizedChatAttachment) => void
  onDownload: (att: NormalizedChatAttachment) => void
}>) {
  const { t } = useTranslation()
  const { data: serverAsset } = useChatFileMetadata(attachment.fileAssetId)
  const meta = resolveAttachmentMetadata(attachment, serverAsset)
  const category = resolveFileCategory(meta.fileName, meta.contentType)
  const canPreview = isInlinePreviewable(meta.fileName, meta.contentType)

  return (
    <Attachment size="sm" className="w-72 max-w-full flex-nowrap sm:w-80">
      {canPreview && (
        <AttachmentTrigger
          className="cursor-pointer"
          onClick={() => onPreview(attachment)}
          aria-label={t("chatExtra.text.previewNamed", { name: meta.fileName })}
        />
      )}
      <AttachmentMedia>
        <FileTypeIcon fileName={meta.fileName} category={category} size="sm" />
      </AttachmentMedia>
      <AttachmentContent className="min-w-0">
        <AttachmentTitle
          title={meta.fileName}
          className="line-clamp-2 whitespace-normal break-words [overflow-wrap:anywhere]"
        >
          {meta.fileName}
        </AttachmentTitle>
        <AttachmentDescription>{formatFileSize(meta.sizeBytes)}</AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions className="shrink-0">
        {canPreview && (
          <AttachmentAction
            onClick={() => onPreview(attachment)}
            aria-label={t("chatExtra.text.previewNamed", { name: meta.fileName })}
          >
            <EyeIcon />
          </AttachmentAction>
        )}
        <AttachmentAction
          disabled={isDownloading}
          onClick={() => onDownload(attachment)}
          aria-label={t("chatExtra.text.downloadNamed", { name: meta.fileName })}
        >
          {isDownloading ? <Spinner className="size-3.5" /> : <DownloadIcon />}
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  )
}

function ChatMessageAttachmentsBody({
  attachments,
  onPreviewAttachment,
}: Readonly<{
  attachments: NormalizedChatAttachment[]
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}>) {
  const downloadMutation = useDownloadChatAttachmentMutation()
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null)

  const { images, files } = React.useMemo(() => {
    const nextImages: NormalizedChatAttachment[] = []
    const nextFiles: NormalizedChatAttachment[] = []
    for (const att of attachments) {
      if (isImageFile(att.originalFileName, att.contentType)) {
        nextImages.push(att)
      } else {
        nextFiles.push(att)
      }
    }
    return { images: nextImages, files: nextFiles }
  }, [attachments])

  const handleDownload = React.useCallback(
    (item: NormalizedChatAttachment) => {
      if (downloadingId === item.id) {
        return
      }
      setDownloadingId(item.id)
      downloadMutation.mutate(item, {
        onSettled: () => setDownloadingId((cur) => (cur === item.id ? null : cur)),
      })
    },
    [downloadMutation, downloadingId]
  )

  return (
    <div className="flex max-w-full min-w-0 flex-col gap-1.5">
      <ImageAttachmentGrid
        images={images}
        downloadingId={downloadingId}
        onPreview={onPreviewAttachment}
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

export function ChatMessageAttachments({
  attachments,
  onPreviewAttachment,
}: Readonly<{
  attachments: NormalizedChatAttachment[]
  onPreviewAttachment: (attachment: NormalizedChatAttachment) => void
}>) {
  if (attachments.length === 0) {
    return null
  }
  return (
    <ChatMessageAttachmentsBody
      attachments={attachments}
      onPreviewAttachment={onPreviewAttachment}
    />
  )
}
