import * as React from "react"
import {
  MessageSquareReplyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SmilePlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  type NormalizedChatMessage,
  QUICK_REACTION_EMOJIS,
} from "@/lib/chat/chat-types"

function QuickEmojiPopover({
  open,
  onOpenChange,
  onPick,
}: Readonly<{
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (emoji: string) => void
}>) {
  const [mounted, setMounted] = React.useState(false)

  if (!mounted && !open) {
    return (
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Add reaction"
        onClick={() => {
          setMounted(true)
          onOpenChange(true)
        }}
      >
        <SmilePlusIcon className="size-3.5" />
      </Button>
    )
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-xs" aria-label="Add reaction" />
        }
      >
        <SmilePlusIcon className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-1.5" align="center">
        <div className="flex items-center gap-1">
          {QUICK_REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`React with ${emoji}`}
              onClick={() => {
                onPick(emoji)
                onOpenChange(false)
              }}
              className="rounded-md px-1.5 py-1 text-base transition-transform hover:scale-110 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {emoji}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export interface ChatMessageActionsProps {
  message: NormalizedChatMessage
  isMe: boolean
  canModerate: boolean
  allowReply?: boolean
  isPinning?: boolean
  onReact: (emoji: string) => void
  onReply?: () => void
  onEdit: () => void
  onDelete: () => void
  onTogglePin: () => void
}

function MessageActionsDropdown({
  message,
  isMe,
  canDelete,
  isPinning,
  open,
  onOpenChange,
  onTogglePin,
  onEdit,
  onDelete,
}: Readonly<{
  message: NormalizedChatMessage
  isMe: boolean
  canDelete: boolean
  isPinning: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onTogglePin: () => void
  onEdit: () => void
  onDelete: () => void
}>) {
  const [mounted, setMounted] = React.useState(false)

  if (!mounted && !open) {
    return (
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Message actions"
        onClick={() => {
          setMounted(true)
          onOpenChange(true)
        }}
      >
        <MoreHorizontalIcon className="size-3.5" />
      </Button>
    )
  }

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-xs" aria-label="Message actions" />
        }
      >
        <MoreHorizontalIcon className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={isMe ? "end" : "start"}>
        <DropdownMenuItem disabled={isPinning} onClick={onTogglePin}>
          {message.isPinned ? <PinOffIcon /> : <PinIcon />}
          <span>{message.isPinned ? "Unpin message" : "Pin message"}</span>
        </DropdownMenuItem>
        {isMe && (
          <DropdownMenuItem onClick={onEdit}>
            <PencilIcon />
            <span>Edit message</span>
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2Icon />
              <span>Delete message</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ChatMessageActions({
  message,
  isMe,
  canModerate,
  allowReply = true,
  isPinning = false,
  onReact,
  onReply,
  onEdit,
  onDelete,
  onTogglePin,
}: Readonly<ChatMessageActionsProps>) {
  const [emojiOpen, setEmojiOpen] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const keepVisible = emojiOpen || menuOpen

  return (
    <div
      className={`hidden shrink-0 items-center gap-0.5 rounded-lg border bg-background/95 p-0.5 shadow-xs transition-opacity md:flex ${
        keepVisible
          ? "opacity-100"
          : "opacity-0 group-focus-within/message:opacity-100 group-hover/message:opacity-100"
      }`}
    >
      <QuickEmojiPopover
        open={emojiOpen}
        onOpenChange={setEmojiOpen}
        onPick={onReact}
      />
      {allowReply && onReply && (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onReply}
          aria-label="Reply in thread"
        >
          <MessageSquareReplyIcon className="size-3.5" />
        </Button>
      )}
      <MessageActionsDropdown
        message={message}
        isMe={isMe}
        canDelete={isMe || canModerate}
        isPinning={isPinning}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        onTogglePin={onTogglePin}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  )
}
