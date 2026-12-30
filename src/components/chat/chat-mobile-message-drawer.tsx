import i18n from "@/lib/i18n"
import { useTranslation as useChatExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CopyIcon, PencilIcon, PinIcon, PinOffIcon, ReplyIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/toast"
import { groupMessageReactions } from "@/lib/chat/chat-formatters"
import {
  type GroupedChatReaction,
  type NormalizedChatMessage,
  QUICK_REACTION_EMOJIS,
} from "@/lib/chat/chat-types"

function ReactionStickerRow({
  reactions,
  onSelectEmoji,
}: Readonly<{
  reactions: GroupedChatReaction[]
  onSelectEmoji: (emoji: string, alreadyReacted: boolean) => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex items-center justify-between gap-1 px-4 pt-2 pb-3">
      {QUICK_REACTION_EMOJIS.map((emoji) => {
        const match = reactions.find((r) => r.emoji === emoji)
        const reacted = Boolean(match?.reactedByMe)
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelectEmoji(emoji, reacted)}
            className={`flex size-11 items-center justify-center rounded-full text-2xl transition-transform active:scale-95 ${
              reacted ? "bg-primary/15 ring-2 ring-primary" : "bg-muted/70 hover:bg-accent"
            }`}
            aria-label={chatExtraT("chatExtra.dynamic.reactWith", { emoji })}
          >
            {emoji}
          </button>
        )
      })}
    </div>
  )
}

function MobileActionButtons({
  message,
  isMe,
  canDelete,
  isPinning,
  onReply,
  onTogglePin,
  onCopy,
  onEdit,
  onDelete,
}: Readonly<{
  message: NormalizedChatMessage
  isMe: boolean
  canDelete: boolean
  isPinning?: boolean
  onReply: () => void
  onTogglePin: () => void
  onCopy: () => void
  onEdit: () => void
  onDelete: () => void
}>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  return (
    <div className="flex flex-col gap-1 p-2 pb-4">
      <Button variant="ghost" className="h-11 justify-start gap-3 px-3 text-sm" onClick={onReply}>
        <ReplyIcon className="size-4" />
        <span>{chatExtraT("chatExtra.text.reply", { defaultValue: "Reply" })}</span>
      </Button>

      <Button
        variant="ghost"
        disabled={isPinning}
        className="h-11 justify-start gap-3 px-3 text-sm"
        onClick={onTogglePin}
      >
        {message.isPinned ? <PinOffIcon className="size-4" /> : <PinIcon className="size-4" />}
        <span>
          {message.isPinned
            ? chatExtraT("chatExtra.dynamic.unpin")
            : chatExtraT("chatExtra.dynamic.pin")}
        </span>
      </Button>

      {message.body && (
        <Button variant="ghost" className="h-11 justify-start gap-3 px-3 text-sm" onClick={onCopy}>
          <CopyIcon className="size-4" />
          <span>{chatExtraT("chatExtra.text.copy_text", { defaultValue: "Copy text" })}</span>
        </Button>
      )}

      {isMe && (
        <Button variant="ghost" className="h-11 justify-start gap-3 px-3 text-sm" onClick={onEdit}>
          <PencilIcon className="size-4" />
          <span>{chatExtraT("chatExtra.text.edit_message", { defaultValue: "Edit message" })}</span>
        </Button>
      )}

      {canDelete && (
        <>
          <Separator className="my-1" />
          <Button
            variant="ghost"
            className="h-11 justify-start gap-3 px-3 text-sm text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2Icon className="size-4" />
            <span>
              {chatExtraT("chatExtra.text.delete_message", { defaultValue: "Delete message" })}
            </span>
          </Button>
        </>
      )}
    </div>
  )
}

export interface ChatMobileMessageDrawerProps {
  message: NormalizedChatMessage | null
  currentUserId: string
  canModerate: boolean
  isPinning?: boolean
  onOpenChange: (open: boolean) => void
  onToggleReaction: (messageId: string, emoji: string, alreadyReacted: boolean) => void
  onReply: (message: NormalizedChatMessage) => void
  onTogglePin: (message: NormalizedChatMessage) => void
  onStartEdit: (message: NormalizedChatMessage) => void
  onDelete: (messageId: string) => void
}

export function ChatMobileMessageDrawer(props: Readonly<ChatMobileMessageDrawerProps>) {
  const { t: chatExtraT } = useChatExtraTranslation()
  const { message, currentUserId, canModerate, onOpenChange } = props
  const isTombstoned = Boolean(
    message && (message.deletedAtUtc || (message.body === null && message.attachments.length === 0))
  )
  const open = Boolean(message && !isTombstoned)

  React.useEffect(() => {
    if (message && isTombstoned) {
      onOpenChange(false)
    }
  }, [isTombstoned, message, onOpenChange])

  const activeMessage = open ? message : null

  const reactions = React.useMemo(
    () => (activeMessage ? groupMessageReactions(activeMessage.reactions, currentUserId) : []),
    [activeMessage, currentUserId]
  )

  const close = () => onOpenChange(false)

  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
      <DrawerContent>
        <DrawerHeader className="sr-only">
          <DrawerTitle>
            {chatExtraT("chatExtra.text.message_actions", { defaultValue: "Message actions" })}
          </DrawerTitle>
          <DrawerDescription>
            {chatExtraT("chatExtra.text.react_reply_pin_or_manage_this_message", {
              defaultValue: "React, reply, pin, or manage this message.",
            })}
          </DrawerDescription>
        </DrawerHeader>

        {activeMessage && (
          <>
            <ReactionStickerRow
              reactions={reactions}
              onSelectEmoji={(emoji, alreadyReacted) => {
                props.onToggleReaction(activeMessage.id, emoji, alreadyReacted)
                close()
              }}
            />

            <Separator />

            <MobileActionButtons
              message={activeMessage}
              isMe={activeMessage.authorUserId === currentUserId}
              canDelete={activeMessage.authorUserId === currentUserId || canModerate}
              isPinning={props.isPinning}
              onReply={() => {
                props.onReply(activeMessage)
                close()
              }}
              onTogglePin={() => {
                props.onTogglePin(activeMessage)
                close()
              }}
              onCopy={() => {
                if (activeMessage.body) {
                  void navigator.clipboard
                    .writeText(activeMessage.body)
                    .then(() => {
                      toast.add({ type: "success", title: i18n.t("chatExtra.text.copied") })
                    })
                    .catch(() => {
                      toast.add({
                        type: "error",
                        title: i18n.t("chatExtra.text.copyFailed"),
                        description: i18n.t("chatExtra.text.clipboardDenied"),
                      })
                    })
                }
                close()
              }}
              onEdit={() => {
                props.onStartEdit(activeMessage)
                close()
              }}
              onDelete={() => {
                props.onDelete(activeMessage.id)
                close()
              }}
            />
          </>
        )}
      </DrawerContent>
    </Drawer>
  )
}
