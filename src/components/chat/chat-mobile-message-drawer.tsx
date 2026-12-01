import * as React from "react"
import {
  CopyIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  ReplyIcon,
  Trash2Icon,
} from "lucide-react"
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
}: {
  reactions: GroupedChatReaction[]
  onSelectEmoji: (emoji: string, alreadyReacted: boolean) => void
}) {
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
              reacted
                ? "bg-primary/15 ring-2 ring-primary"
                : "bg-muted/70 hover:bg-accent"
            }`}
            aria-label={`React with ${emoji}`}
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
  onReply,
  onTogglePin,
  onCopy,
  onEdit,
  onDelete,
}: {
  message: NormalizedChatMessage
  isMe: boolean
  canDelete: boolean
  onReply: () => void
  onTogglePin: () => void
  onCopy: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex flex-col gap-1 p-2 pb-4">
      <Button
        variant="ghost"
        className="h-11 justify-start gap-3 px-3 text-sm"
        onClick={onReply}
      >
        <ReplyIcon className="size-4" />
        <span>Reply</span>
      </Button>

      <Button
        variant="ghost"
        className="h-11 justify-start gap-3 px-3 text-sm"
        onClick={onTogglePin}
      >
        {message.isPinned ? (
          <PinOffIcon className="size-4" />
        ) : (
          <PinIcon className="size-4" />
        )}
        <span>{message.isPinned ? "Unpin message" : "Pin message"}</span>
      </Button>

      {message.body && (
        <Button
          variant="ghost"
          className="h-11 justify-start gap-3 px-3 text-sm"
          onClick={onCopy}
        >
          <CopyIcon className="size-4" />
          <span>Copy text</span>
        </Button>
      )}

      {isMe && (
        <Button
          variant="ghost"
          className="h-11 justify-start gap-3 px-3 text-sm"
          onClick={onEdit}
        >
          <PencilIcon className="size-4" />
          <span>Edit message</span>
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
            <span>Delete message</span>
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
  onOpenChange: (open: boolean) => void
  onToggleReaction: (
    messageId: string,
    emoji: string,
    alreadyReacted: boolean
  ) => void
  onReply: (message: NormalizedChatMessage) => void
  onTogglePin: (message: NormalizedChatMessage) => void
  onStartEdit: (message: NormalizedChatMessage) => void
  onDelete: (messageId: string) => void
}

export function ChatMobileMessageDrawer(props: ChatMobileMessageDrawerProps) {
  const { message, currentUserId, canModerate, onOpenChange } = props

  const reactions = React.useMemo(
    () =>
      message ? groupMessageReactions(message.reactions, currentUserId) : [],
    [currentUserId, message]
  )

  if (!message) {
    return null
  }

  const isMe = message.authorUserId === currentUserId
  const close = () => onOpenChange(false)

  return (
    <Drawer open onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
      <DrawerContent>
        <DrawerHeader className="sr-only">
          <DrawerTitle>Message actions</DrawerTitle>
          <DrawerDescription>
            React, reply, pin, or manage this message.
          </DrawerDescription>
        </DrawerHeader>

        <ReactionStickerRow
          reactions={reactions}
          onSelectEmoji={(emoji, alreadyReacted) => {
            props.onToggleReaction(message.id, emoji, alreadyReacted)
            close()
          }}
        />

        <Separator />

        <MobileActionButtons
          message={message}
          isMe={isMe}
          canDelete={isMe || canModerate}
          onReply={() => {
            props.onReply(message)
            close()
          }}
          onTogglePin={() => {
            props.onTogglePin(message)
            close()
          }}
          onCopy={() => {
            if (message.body) {
              void navigator.clipboard.writeText(message.body).then(() => {
                toast.add({ type: "success", title: "Message copied" })
              })
            }
            close()
          }}
          onEdit={() => {
            props.onStartEdit(message)
            close()
          }}
          onDelete={() => {
            props.onDelete(message.id)
            close()
          }}
        />
      </DrawerContent>
    </Drawer>
  )
}
