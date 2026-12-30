import type { TFunction } from "i18next"
import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AtSignIcon, PaperclipIcon, SendHorizontalIcon, XIcon } from "lucide-react"
import { ChatPresenceAvatar } from "@/components/chat/chat-presence-avatar"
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
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { InputGroupAddon, InputGroupButton } from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import { mergeFileAssetMetadata } from "@/hooks/use-chat-attachment-download"
import { useIsMobile } from "@/hooks/use-mobile"
import { resolveMentionHandle } from "@/lib/chat/chat-mentions"
import type { ChatUserSummary, PendingChatAttachment } from "@/lib/chat/chat-types"
import { formatFileSize, resolveFileCategory } from "@/lib/files/file-categories"

function resolvePendingDisplayMeta(item: PendingChatAttachment) {
  const inputSize = Number(item.uploadedInput?.sizeBytes)
  return mergeFileAssetMetadata(
    {
      fileName: item.uploadedInput?.fileName ?? item.file.name,
      contentType: item.uploadedInput?.contentType ?? item.file.type,
      sizeBytes: Number.isFinite(inputSize) && inputSize > 0 ? inputSize : item.file.size,
    },
    item.asset
  )
}

function formatUploadStatusLabel(
  item: PendingChatAttachment,
  sizeBytes: number,
  t: TFunction
): string {
  if (item.status === "uploading")
    return t("chatExtra.text.uploading_progress", { progress: item.progress })
  if (item.status === "error") return item.error ?? t("chatExtra.text.upload_failed")
  return formatFileSize(sizeBytes)
}

export function PendingUploadsStrip({
  items,
  onRemove,
}: Readonly<{
  items: PendingChatAttachment[]
  onRemove: (localId: string) => void
}>) {
  const { t } = useChatExtraTranslation()
  if (items.length === 0) {
    return null
  }
  return (
    <AttachmentGroup>
      {items.map((item) => {
        const meta = resolvePendingDisplayMeta(item)
        return (
          <Attachment key={item.localId} size="xs" state={item.status}>
            <AttachmentMedia>
              {item.status === "uploading" ? (
                <Spinner className="size-3.5" />
              ) : (
                <FileTypeIcon
                  fileName={meta.fileName}
                  category={resolveFileCategory(meta.fileName, meta.contentType)}
                  size="sm"
                />
              )}
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{meta.fileName}</AttachmentTitle>
              <AttachmentDescription>
                {formatUploadStatusLabel(item, meta.sizeBytes, t)}
              </AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              <AttachmentAction
                onClick={() => onRemove(item.localId)}
                aria-label={t("chatExtra.text.remove_named", { name: meta.fileName })}
              >
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        )
      })}
    </AttachmentGroup>
  )
}

function MentionPickerList({
  users,
  onPick,
}: Readonly<{
  users: ChatUserSummary[]
  onPick: (user: ChatUserSummary) => void
}>) {
  return (
    <>
      {users.map((u) => (
        <button
          key={u.id}
          type="button"
          onClick={() => onPick(u)}
          className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs hover:bg-accent"
        >
          <ChatPresenceAvatar
            initials={u.initials}
            avatarUrl={u.avatarUrl}
            online={u.online}
            size="sm"
          />
          <span className="min-w-0 flex-1 truncate font-medium">{u.name}</span>
          <span className="shrink-0 truncate text-muted-foreground">
            @{resolveMentionHandle(u)}
          </span>
        </button>
      ))}
    </>
  )
}

export function MentionPickerButton({
  disabled,
  users,
  onSelectUser,
}: Readonly<{
  disabled: boolean
  users: ChatUserSummary[]
  onSelectUser: (user: ChatUserSummary) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  if (users.length === 0) {
    return null
  }
  const handlePick = (u: ChatUserSummary) => {
    onSelectUser(u)
    setOpen(false)
  }

  if (isMobile) {
    return (
      <>
        <InputGroupButton
          size="icon-xs"
          disabled={disabled}
          onClick={() => setOpen(true)}
          aria-label={chatExtraT("chatExtra.text.mention_teammate", {
            defaultValue: "Mention teammate",
          })}
        >
          <AtSignIcon />
        </InputGroupButton>
        <Drawer open={open} onOpenChange={setOpen} swipeDirection="down" showSwipeHandle>
          <DrawerContent className="max-h-[70dvh]">
            <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
              <DrawerTitle>
                {chatExtraT("chatExtra.text.mention_channel_member", {
                  defaultValue: "Mention channel member",
                })}
              </DrawerTitle>
            </DrawerHeader>
            <div className="min-h-0 flex-1 overflow-y-auto p-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <MentionPickerList users={users} onPick={handlePick} />
            </div>
          </DrawerContent>
        </Drawer>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <InputGroupButton
            size="icon-xs"
            disabled={disabled}
            aria-label={chatExtraT("chatExtra.text.mention_teammate", {
              defaultValue: "Mention teammate",
            })}
          />
        }
      >
        <AtSignIcon />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-1.5" align="start">
        <div className="px-2 pb-1 text-[11px] font-medium text-muted-foreground">
          {chatExtraT("chatExtra.text.channel_members", { defaultValue: "Channel members" })}
        </div>
        <div className="max-h-48 overflow-y-auto">
          <MentionPickerList users={users} onPick={handlePick} />
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function ComposerToolbarAddon({
  disabled,
  isBusy,
  isSendDisabled,
  sendLabel,
  mentionableUsers,
  onPickFiles,
  onInsertMention,
  onSubmit,
}: Readonly<{
  disabled: boolean
  isBusy: boolean
  isSendDisabled: boolean
  sendLabel: string
  mentionableUsers: ChatUserSummary[]
  onPickFiles: () => void
  onInsertMention: (user: ChatUserSummary) => void
  onSubmit: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <InputGroupAddon align="block-end" className="justify-between">
      <div className="flex items-center gap-1">
        <InputGroupButton
          size="icon-xs"
          disabled={disabled}
          onClick={onPickFiles}
          aria-label={chatExtraT("chatExtra.text.attach_files", { defaultValue: "Attach files" })}
        >
          <PaperclipIcon />
        </InputGroupButton>
        <MentionPickerButton
          disabled={disabled}
          users={mentionableUsers}
          onSelectUser={onInsertMention}
        />
      </div>

      <InputGroupButton variant="default" size="xs" disabled={isSendDisabled} onClick={onSubmit}>
        {isBusy ? <Spinner /> : <SendHorizontalIcon />}
        <span>{sendLabel}</span>
      </InputGroupButton>
    </InputGroupAddon>
  )
}
