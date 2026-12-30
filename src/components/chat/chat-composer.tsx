import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import { ComposerToolbarAddon, PendingUploadsStrip } from "@/components/chat/chat-composer-parts"
import { ChatMentionSuggestionsMenu } from "@/components/chat/chat-mention-menu"
import { ChatComposerReplyBanner } from "@/components/chat/chat-reply-quote"
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group"
import { useChatComposerAttachments } from "@/hooks/use-chat-attachments"
import { useChatMentionAutocomplete } from "@/hooks/use-chat-mention-autocomplete"
import type { ChatUserSummary, NormalizedChatMessage } from "@/lib/chat/chat-types"
import { FILE_INPUT_ACCEPT } from "@/lib/files/file-categories"

const EMPTY_MENTIONABLE_USERS: ChatUserSummary[] = []

function resolveSendLabel(isUploading: boolean, isSending: boolean): string {
  if (isUploading) {
    return "chatExtra.text.uploading"
  }
  return isSending ? "chatExtra.text.sending" : "chatExtra.text.send"
}

function useFocusOnReplyChange(
  replyingToId: string | undefined,
  ref: React.RefObject<HTMLTextAreaElement | null>
) {
  React.useEffect(() => {
    if (replyingToId) {
      ref.current?.focus()
    }
  }, [ref, replyingToId])
}

function ComposerHiddenFileInput({
  inputRef,
  onFilesSelected,
}: Readonly<{
  inputRef: React.RefObject<HTMLInputElement | null>
  onFilesSelected: (files: FileList) => void
}>) {
  return (
    <input
      ref={inputRef}
      type="file"
      multiple
      accept={FILE_INPUT_ACCEPT}
      className="hidden"
      onChange={(event) => {
        if (event.target.files?.length) {
          onFilesSelected(event.target.files)
          event.target.value = ""
        }
      }}
    />
  )
}

function ComposerInputBox({
  textareaRef,
  draft,
  placeholder,
  disabled,
  hasReplyTarget,
  mentions,
  toolbarSlot,
  onChangeDraft,
  onTyping,
  onSubmit,
  onCancelReply,
}: Readonly<{
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  draft: string
  placeholder: string
  disabled: boolean
  hasReplyTarget: boolean
  mentions: ReturnType<typeof useChatMentionAutocomplete>
  toolbarSlot: React.ReactNode
  onChangeDraft: (val: string) => void
  onTyping?: () => void
  onSubmit: () => void
  onCancelReply?: () => void
}>) {
  return (
    <div className="relative">
      <ChatMentionSuggestionsMenu
        open={mentions.isMenuOpen}
        query={mentions.query}
        users={mentions.filteredUsers}
        selectedIndex={mentions.selectedIndex}
        onHoverIndex={mentions.setSelectedIndex}
        onSelectUser={mentions.selectUser}
      />

      <InputGroup>
        <InputGroupTextarea
          ref={textareaRef}
          value={draft}
          disabled={disabled}
          onChange={(event) => {
            const val = event.target.value
            onChangeDraft(val)
            mentions.syncCaret(event.target.selectionStart, true)
            if (val.trim()) {
              onTyping?.()
            }
          }}
          onClick={(e) => mentions.syncCaret(e.currentTarget.selectionStart)}
          onSelect={(e) => mentions.syncCaret(e.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.key === "Process") {
              return
            }
            if (mentions.handleKeyDown(event)) {
              return
            }
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              onSubmit()
            } else if (event.key === "Escape" && hasReplyTarget) {
              onCancelReply?.()
            }
          }}
          placeholder={placeholder}
          rows={1}
          className="min-h-10 max-h-32"
        />
        {toolbarSlot}
      </InputGroup>
    </div>
  )
}

export interface ChatComposerProps {
  channelId: string
  placeholder: string
  disabled?: boolean
  isSending: boolean
  mentionableUsers?: ChatUserSummary[]
  replyingTo?: { message: NormalizedChatMessage; authorName: string } | null
  onCancelReply?: () => void
  onTyping?: () => void
  onSendMessage: (payload: {
    body: string | null
    attachments: SendMessageAttachmentInput[] | null
  }) => Promise<boolean> | boolean | void
}

export function ChatComposer(props: Readonly<ChatComposerProps>) {
  const { t } = useTranslation()
  const { channelId, isSending, onSendMessage } = props
  const disabled = Boolean(props.disabled)
  const mentionableUsers = props.mentionableUsers ?? EMPTY_MENTIONABLE_USERS
  const [draft, setDraft] = React.useState("")
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const uploads = useChatComposerAttachments(channelId)
  const mentions = useChatMentionAutocomplete({
    draft,
    setDraft,
    disabled,
    mentionableUsers,
    textareaRef,
  })
  useFocusOnReplyChange(props.replyingTo?.message.id, textareaRef)

  const isBusy = isSending || uploads.isUploading
  const isSendDisabled =
    disabled || isBusy || (!draft.trim() && uploads.readyAttachments.length === 0)

  const handleSubmit = React.useCallback(async () => {
    if (isSendDisabled) {
      return
    }
    const ok = await onSendMessage({
      body: draft.trim() || null,
      attachments: uploads.readyAttachments.length > 0 ? uploads.readyAttachments : null,
    })
    if (ok !== false) {
      setDraft("")
      mentions.syncCaret(0, true)
      uploads.clearAttachments()
    }
  }, [draft, isSendDisabled, mentions, onSendMessage, uploads])

  return (
    <div
      className="flex shrink-0 flex-col gap-2 p-3"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (!disabled && e.dataTransfer.files.length > 0) {
          uploads.addFiles(e.dataTransfer.files)
        }
      }}
    >
      {props.replyingTo && props.onCancelReply && (
        <ChatComposerReplyBanner
          message={props.replyingTo.message}
          authorName={props.replyingTo.authorName}
          onCancel={props.onCancelReply}
        />
      )}

      <PendingUploadsStrip items={uploads.items} onRemove={uploads.removeAttachment} />

      <ComposerHiddenFileInput inputRef={fileInputRef} onFilesSelected={uploads.addFiles} />

      <ComposerInputBox
        textareaRef={textareaRef}
        draft={draft}
        placeholder={props.placeholder}
        disabled={disabled}
        hasReplyTarget={Boolean(props.replyingTo)}
        mentions={mentions}
        onChangeDraft={setDraft}
        onTyping={props.onTyping}
        onSubmit={handleSubmit}
        onCancelReply={props.onCancelReply}
        toolbarSlot={
          <ComposerToolbarAddon
            disabled={disabled}
            isBusy={isBusy}
            isSendDisabled={isSendDisabled}
            sendLabel={t(resolveSendLabel(uploads.isUploading, isSending))}
            mentionableUsers={mentionableUsers}
            onPickFiles={() => fileInputRef.current?.click()}
            onInsertMention={mentions.selectUser}
            onSubmit={handleSubmit}
          />
        }
      />
    </div>
  )
}
