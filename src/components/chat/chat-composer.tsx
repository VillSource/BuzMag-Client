import * as React from "react"
import {
  FileTextIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  XIcon,
} from "lucide-react"
import type { ChatAttachmentItem } from "@/adapters/types"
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
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"

function PendingAttachmentsBar({
  attachments,
  onRemove,
}: {
  attachments: ChatAttachmentItem[]
  onRemove: (attachmentId: string) => void
}) {
  if (attachments.length === 0) {
    return null
  }

  return (
    <AttachmentGroup>
      {attachments.map((att) => (
        <Attachment key={att.id} size="xs">
          <AttachmentMedia>
            <FileTextIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{att.title}</AttachmentTitle>
            <AttachmentDescription>{att.description}</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction
              onClick={() => onRemove(att.id)}
              aria-label={`Remove ${att.title}`}
            >
              <XIcon />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
    </AttachmentGroup>
  )
}

export interface ChatComposerProps {
  conversationTitle: string
  isSending: boolean
  onSendMessage: (payload: {
    text: string
    attachments?: ChatAttachmentItem[]
  }) => void
}

export function ChatComposer({
  conversationTitle,
  isSending,
  onSendMessage,
}: ChatComposerProps) {
  const [draft, setDraft] = React.useState("")
  const [pendingAttachments, setPendingAttachments] = React.useState<
    ChatAttachmentItem[]
  >([])
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleSubmit = React.useCallback(() => {
    const trimmed = draft.trim()
    if (!trimmed && pendingAttachments.length === 0) {
      return
    }
    onSendMessage({
      text: trimmed,
      attachments:
        pendingAttachments.length > 0 ? pendingAttachments : undefined,
    })
    setDraft("")
    setPendingAttachments([])
  }, [draft, onSendMessage, pendingAttachments])

  const handleFileChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? [])
      if (files.length === 0) {
        return
      }
      const next: ChatAttachmentItem[] = files.map((file) => ({
        id: `pending-${file.name}-${Date.now()}`,
        title: file.name,
        description: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        kind: file.type.startsWith("image/") ? "image" : "file",
      }))
      setPendingAttachments((prev) => [...prev, ...next])
      event.target.value = ""
    },
    []
  )

  const handleRemovePending = React.useCallback((attachmentId: string) => {
    setPendingAttachments((prev) =>
      prev.filter((item) => item.id !== attachmentId)
    )
  }, [])

  const isSendDisabled =
    isSending || (!draft.trim() && pendingAttachments.length === 0)

  return (
    <div className="flex shrink-0 flex-col gap-2 p-3">
      <PendingAttachmentsBar
        attachments={pendingAttachments}
        onRemove={handleRemovePending}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <InputGroup>
        <InputGroupTextarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              handleSubmit()
            }
          }}
          placeholder={`Message ${conversationTitle}...`}
          rows={1}
          className="min-h-10 max-h-32"
        />
        <InputGroupAddon align="block-end" className="justify-between">
          <InputGroupButton
            size="icon-xs"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach files"
          >
            <PaperclipIcon />
          </InputGroupButton>

          <InputGroupButton
            variant="default"
            size="xs"
            disabled={isSendDisabled}
            onClick={handleSubmit}
          >
            {isSending ? <Spinner /> : <SendHorizontalIcon />}
            <span>{isSending ? "Sending" : "Send"}</span>
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}
